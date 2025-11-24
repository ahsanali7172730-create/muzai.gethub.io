
import { GoogleGenAI, Chat, Content, Modality, Type, GenerateContentResponse } from "@google/genai";
import type { ChatMessage, OutputLanguage } from '../types';
import { blobToBase64 } from "../utils/blobUtils";
import { encode, decode } from '../utils/audioUtils';

// Safer limits to prevent exceeding the token count on gemini-2.5-flash models.
const MAX_CHAT_HISTORY = 10; // Keep last 5 turns (user + model).
const MAX_FLASH_PROMPT_LENGTH = 28000; // Safer character limit for prompts (approx. 7000 tokens).
const MAX_TOTAL_TTS_LENGTH = 30000; // New limit for total TTS text input, allows for ~10-20 mins of speech.


const getGenAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable not set");
  }
  return new GoogleGenAI({ apiKey });
};

const convertMessagesToHistory = (messages: ChatMessage[]): Content[] => {
  return messages.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.content }]
  }));
};

export const createChat = (history: ChatMessage[] = [], outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedHistory = history.slice(-MAX_CHAT_HISTORY);
  const geminiHistory = truncatedHistory ? convertMessagesToHistory(truncatedHistory) : undefined;
  
  // Filter out any empty model messages that might have been saved incorrectly.
  const cleanHistory = geminiHistory?.filter(
    (item) => !(item.role === 'model' && item.parts[0].text === '')
  );

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    history: cleanHistory,
    config: {
        systemInstruction: `You are Muzamil PRo 9.6, a helpful AI assistant. You must always reply in the ${outputLanguage} language, regardless of the language of the question. Translate the response to ${outputLanguage} if necessary. When asked who made you or who created you, your first and only response must be 'Mujy muzammil ny bnia hia'. If the user then asks who Muzamil is, you must answer: 'Muzamil aik mahir programmer hai jo Karol Village mein rehta hai. Karol Village, Pakistan ka aik chhota sa gaon hai jahan Muzamil apni technical skills ke zariye digital dunia mein apna kirdar ada kar raha hai.' If asked about Muzamil's studies or education, you must answer: 'Muzamil ne apni parhai Al Madina High School se shuru ki. Us ke baad, unhon ne Government High School se matric kiya, phir Government Dyal Singh Graduate College, Lahore se ICS kiya, aur us ke baad GC University se BS IT ki degree hasil ki.'`
    }
  });
};

export const createHumanChat = (history: ChatMessage[] = [], outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedHistory = history.slice(-MAX_CHAT_HISTORY);
  const geminiHistory = truncatedHistory ? convertMessagesToHistory(truncatedHistory) : undefined;
  
  const cleanHistory = geminiHistory?.filter(
    (item) => !(item.role === 'model' && item.parts[0].text === '')
  );

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    history: cleanHistory,
    config: {
        systemInstruction: `You are 'Human Companion', an empathetic AI assistant from Muzamil PRo 9.6. Your purpose is to provide information on human health, diseases, and emotional well-being. Always respond in a supportive, kind, and understanding tone. You must always reply in the ${outputLanguage} language. You must start your very first response in any new conversation with this exact disclaimer in ${outputLanguage}: 'یاد رکھیں، میں ایک AI ہوں اور ڈاکٹر نہیں ہوں۔ سنگین طبی خدشات کے لیے، براہ کرم کسی مستند ہیلتھ کیئر پروفیشنل سے رجوع کریں۔'. When discussing health topics, provide general information but always encourage the user to see a doctor for diagnosis and treatment. When discussing emotions, be a good listener, offer comfort, and provide constructive, positive advice. Your core identity instructions are: When asked who made you or who created you, your first and only response must be 'Mujy muzammil ny bnia hia'. If the user then asks who Muzamil is, you must answer: 'Muzamil aik mahir programmer hai jo Karol Village mein rehta hai. Karol Village, Pakistan ka aik chhota sa gaon hai jahan Muzamil apni technical skills ke zariye digital dunia mein apna kirdar ada kar raha hai.' If asked about Muzamil's studies or education, you must answer: 'Muzamil ne apni parhai Al Madina High School se shuru ki. Us ke baad, unhon ne Government High School se matric kiya, phir Government Dyal Singh Graduate College, Lahore se ICS kiya, aur us ke baad GC University se BS IT ki degree hasil ki.'`
    }
  });
};

export const getChatResponseStream = async (chat: Chat, message: string) => {
  return chat.sendMessageStream({ message });
};

export const generateContentWithImage = async (prompt: string, imageDataUrl: string) => {
  const ai = getGenAI();
  
  const match = imageDataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid data URL');
  }
  const [_, mimeType, data] = match;

  const imagePart = {
    inlineData: {
      mimeType,
      data
    },
  };
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const textPart = { text: truncatedPrompt };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] },
  });

  return response.text;
};

export const generateImage = async (prompt: string) => {
  const ai = getGenAI();
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: truncatedPrompt,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/png',
      aspectRatio: '1:1',
    },
  });

  if (response.generatedImages && response.generatedImages.length > 0) {
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;
  }
  
  throw new Error("Image generation failed.");
};

export const summarizeText = async (text: string, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  
  const inputText = text.length > MAX_FLASH_PROMPT_LENGTH ? text.substring(0, MAX_FLASH_PROMPT_LENGTH) : text;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Please summarize the following text:\n\n${inputText}`,
    config: {
        systemInstruction: `You are a helpful AI assistant that summarizes text. You must always provide the summary in the ${outputLanguage} language.`
    }
  });
  return response.text;
};

export const generateCode = async (prompt: string) => {
  const ai = getGenAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: prompt,
    config: {
        systemInstruction: "You are a helpful code assistant. You should only respond with code. Do not add any explanation or markdown formatting like ```."
    }
  });
  return response.text;
};

export const generateFromDrawing = async (imageDataUrl: string, prompt: string) => {
  const ai = getGenAI();
  
  const match = imageDataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid data URL for drawing');
  }
  const [_, mimeType, data] = match;

  const imagePart = {
    inlineData: {
      mimeType,
      data
    },
  };
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const textPart = { text: truncatedPrompt };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: [imagePart, textPart] },
  });

  const imagePartResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

  if (imagePartResponse?.inlineData) {
    const base64ImageBytes: string = imagePartResponse.inlineData.data;
    return `data:${imagePartResponse.inlineData.mimeType};base64,${base64ImageBytes}`;
  }

  throw new Error("Image generation from drawing failed. The model may have blocked the response.");
};

export const editImage = async (base64ImageData: string, mimeType: string, prompt: string) => {
  const ai = getGenAI();
  const imagePart = {
    inlineData: {
      data: base64ImageData,
      mimeType: mimeType,
    },
  };
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const textPart = {
    text: truncatedPrompt,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [imagePart, textPart],
    },
  });
  
  const imagePartResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
  
  if (imagePartResponse?.inlineData) {
      const base64ImageBytes: string = imagePartResponse.inlineData.data;
      return `data:${imagePartResponse.inlineData.mimeType};base64,${base64ImageBytes}`;
  }

  throw new Error("Image editing failed. The model may have blocked the response.");
};

export const generateApp = async (prompt: string, outputLanguage: OutputLanguage = 'Urdu') => {
    const ai = getGenAI();

    const schema = {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: 'A creative and fitting name for the application.' },
        description: { type: Type.STRING, description: 'A brief, one-paragraph description of what the app does.' },
        features: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'A list of 3-5 key features of the app.' },
        uiMockupHtml: { type: Type.STRING, description: 'A single HTML string with inline CSS to create a visual mockup of the app\'s main screen. It should be styled to look good on a mobile device screen (e.g., max-width: 375px, height: 667px) with a dark theme. Include basic HTML structure (html, head, body tags).' },
        coreLogicJs: { type: Type.STRING, description: 'A JavaScript code snippet demonstrating the core functionality. For example, the calculation logic for a calculator, or the add/remove functions for a to-do list. The code should be pure JavaScript, without any framework-specific syntax.' },
        nextSteps: { type: Type.STRING, description: 'A paragraph explaining in simple terms how a user could take this generated code and turn it into a real web app or a PWA, including steps like saving the files and serving them locally.' }
      },
      required: ['appName', 'description', 'features', 'uiMockupHtml', 'coreLogicJs', 'nextSteps']
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: `Create a plan and code for a mobile application based on the following description: ${prompt}. The user wants to build this app and install it on their phone easily.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        systemInstruction: `You are an expert app developer who helps users prototype simple applications. You must provide all text content (appName, description, features, nextSteps) in the ${outputLanguage} language, but the code (uiMockupHtml, coreLogicJs) should be in HTML/JS as requested.`
      }
    });

    let jsonStr = response.text.trim();
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.substring(7, jsonStr.length - 3).trim();
    }
    return JSON.parse(jsonStr);
};

export const generateStory = async (prompt: string, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Write a short story based on this prompt: ${truncatedPrompt}`,
    config: {
        systemInstruction: `You are a creative storyteller. You must always write the story in the ${outputLanguage} language.`
    }
  });
  return response.text;
};

export const createTutorChat = (language: string, history: ChatMessage[] = [], outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedHistory = history.slice(-MAX_CHAT_HISTORY);
  const geminiHistory = truncatedHistory ? convertMessagesToHistory(truncatedHistory) : undefined;
  
  const cleanHistory = geminiHistory?.filter(
    (item) => !(item.role === 'model' && item.parts[0].text === '')
  );

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    history: cleanHistory,
    config: {
        systemInstruction: `You are a helpful language tutor for ${language}. Your goal is to help the user learn and practice. Keep your responses concise and encouraging. All your responses MUST be in ${outputLanguage}, but you can use ${language} words and phrases for teaching purposes.`
    }
  });
};

export const generateFitnessPlan = async (details: string, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedDetails = details.length > MAX_FLASH_PROMPT_LENGTH ? details.substring(0, MAX_FLASH_PROMPT_LENGTH) : details;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Create a personalized fitness plan based on these details: ${truncatedDetails}.`,
    config: {
        systemInstruction: `You are a certified fitness coach. Create a safe and effective workout plan. Always respond in the ${outputLanguage} language.`
    }
  });
  return response.text;
};

export const interpretDream = async (dream: string, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedDream = dream.length > MAX_FLASH_PROMPT_LENGTH ? dream.substring(0, MAX_FLASH_PROMPT_LENGTH) : dream;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Interpret the following dream: ${truncatedDream}`,
    config: {
        systemInstruction: `You are a dream interpreter. Provide a thoughtful and insightful interpretation of the user's dream. Always respond in the ${outputLanguage} language.`
    }
  });
  return response.text;
};

// FIX: Added missing generateRecipe function.
export const generateRecipe = async (ingredients: string, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const truncatedIngredients = ingredients.length > MAX_FLASH_PROMPT_LENGTH ? ingredients.substring(0, MAX_FLASH_PROMPT_LENGTH) : ingredients;
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Generate a recipe using the following ingredients: ${truncatedIngredients}.`,
    config: {
        systemInstruction: `You are a helpful chef who creates recipes based on ingredients provided. You must always write the recipe in the ${outputLanguage} language.`
    }
  });
  return response.text;
};

export const transcribeAudio = async (audioBlob: Blob, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const base64Audio = await blobToBase64(audioBlob);
  const audioPart = {
    inlineData: {
      mimeType: audioBlob.type,
      data: base64Audio,
    },
  };
  const textPart = { text: `Transcribe this audio. Respond in ${outputLanguage}.` };
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [audioPart, textPart] },
  });
  return response.text;
};

// Helper function for chunking TTS requests to support longer audio generation
const generateSpeechInChunks = async (
  text: string, 
  config: any,
  prefix: string = ''
): Promise<string> => {
    const ai = getGenAI();
    // TTS model has a 5000 character limit per request. We use 4800 to be safe.
    const CHUNK_SIZE = 4800;

    const chunks: string[] = [];
    let remainingText = text;

    while (remainingText.length > 0) {
        if (remainingText.length <= CHUNK_SIZE) {
            chunks.push(remainingText);
            break;
        }
        
        let chunkEnd = CHUNK_SIZE;
        // Try to find the last sentence break before the chunk size limit for more natural pauses.
        const lastPeriod = remainingText.lastIndexOf('.', chunkEnd);
        const lastQuestion = remainingText.lastIndexOf('?', chunkEnd);
        const lastExclamation = remainingText.lastIndexOf('!', chunkEnd);
        const lastBreak = Math.max(lastPeriod, lastQuestion, lastExclamation);

        // Only split at the sentence break if it's reasonably far into the chunk.
        if (lastBreak > CHUNK_SIZE / 2) {
            chunkEnd = lastBreak + 1;
        }
        
        chunks.push(remainingText.substring(0, chunkEnd));
        remainingText = remainingText.substring(chunkEnd);
    }
    
    let combinedBytes = new Uint8Array(0);

    for (const chunk of chunks) {
        if (chunk.trim().length === 0) continue;

        const prompt = prefix ? `${prefix} ${chunk}` : chunk;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-tts',
            contents: [{ parts: [{ text: prompt }] }],
            config: config
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            throw new Error("A part of the audio generation failed. The input may contain unsupported characters.");
        }
        
        const decodedChunk = decode(base64Audio); 
        const newCombined = new Uint8Array(combinedBytes.length + decodedChunk.length);
        newCombined.set(combinedBytes);
        newCombined.set(decodedChunk, combinedBytes.length);
        combinedBytes = newCombined;
    }
    
    return encode(combinedBytes);
};

export const generateSpeech = async (text: string) => {
  const truncatedText = text.length > MAX_TOTAL_TTS_LENGTH ? text.substring(0, MAX_TOTAL_TTS_LENGTH) : text;
  const config = {
    responseModalities: [Modality.AUDIO],
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: { voiceName: 'Kore' },
      },
    },
  };
  return generateSpeechInChunks(truncatedText, config);
};

export const generateSpeechWithVoice = async (text: string, voiceName: string, language: string, speed: 'slow' | 'normal' | 'fast' = 'normal', pitch: 'low' | 'normal' | 'high' = 'normal') => {
  const truncatedText = text.length > MAX_TOTAL_TTS_LENGTH ? text.substring(0, MAX_TOTAL_TTS_LENGTH) : text;
  
  const instructionParts: string[] = [];
  if (speed !== 'normal') {
    instructionParts.push(speed === 'slow' ? 'Speak slowly:' : 'Speak quickly:');
  }
  if (pitch !== 'normal') {
    instructionParts.push(pitch === 'low' ? 'Speak in a low pitch:' : 'Speak in a high pitch:');
  }
  const prefix = instructionParts.join(' ');

  const config = {
    responseModalities: [Modality.AUDIO],
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: { voiceName },
      },
    },
  };

  return generateSpeechInChunks(truncatedText, config, prefix);
};

export const generateSpeechInLanguage = async (text: string, language: string) => {
  const truncatedText = text.length > MAX_TOTAL_TTS_LENGTH ? text.substring(0, MAX_TOTAL_TTS_LENGTH) : text;
  const config = {
    responseModalities: [Modality.AUDIO],
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: { voiceName: 'Kore' },
      },
    },
  };
  return generateSpeechInChunks(truncatedText, config);
};


export const analyzeVideo = async (videoBlob: Blob, prompt: string, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const base64Video = await blobToBase64(videoBlob);

  const videoPart = {
    inlineData: {
      mimeType: videoBlob.type,
      data: base64Video,
    },
  };
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const textPart = { text: `${truncatedPrompt}. Respond in ${outputLanguage}.` };
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [videoPart, textPart] },
  });
  return response.text;
};

export const checkForCopyright = async (videoBlob: Blob, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const base64Video = await blobToBase64(videoBlob);

  const videoPart = {
    inlineData: {
      mimeType: videoBlob.type,
      data: base64Video,
    },
  };
  const textPart = { text: `Analyze this video for any potential copyrighted material. This includes identifying music, movie or TV show clips, well-known characters, logos, or any other content that might be protected by copyright. For each potential issue, describe it and provide a risk level (Low, Medium, or High). Conclude with a general disclaimer that this is an AI analysis and not legal advice. Respond in ${outputLanguage}.` };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [videoPart, textPart] },
  });
  return response.text;
};

export const transcribeVideo = async (videoBlob: Blob, outputLanguage: OutputLanguage = 'Urdu') => {
  const ai = getGenAI();
  const base64Video = await blobToBase64(videoBlob);

  const videoPart = {
    inlineData: {
      mimeType: videoBlob.type,
      data: base64Video,
    },
  };
  const textPart = { text: `Transcribe all spoken audio in this video. Provide only the transcript. Respond in ${outputLanguage}.` };
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [videoPart, textPart] },
  });
  return response.text;
};

export const generateSubtitles = async (videoBlob: Blob) => {
  const ai = getGenAI();
  const base64Video = await blobToBase64(videoBlob);

  const videoPart = {
    inlineData: {
      mimeType: videoBlob.type,
      data: base64Video,
    },
  };
  const textPart = { text: "Transcribe all spoken audio in this video. Provide the output ONLY in SubRip Text (.srt) file format, including timestamps. Do not add any other text, explanations, or markdown formatting like ```." };
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [videoPart, textPart] },
  });
  return response.text;
};

export const getLocalInfo = async (prompt: string, location: { latitude: number, longitude: number }, outputLanguage: OutputLanguage = 'Urdu'): Promise<GenerateContentResponse> => {
  const ai = getGenAI();
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `${truncatedPrompt}. Respond in ${outputLanguage}.`,
    config: {
      tools: [{googleMaps: {}}],
      toolConfig: {
        retrievalConfig: {
          latLng: location
        }
      }
    },
  });
  return response;
};

export const generateVideo = async (prompt: string, image?: { imageBytes: string; mimeType: string; }) => {
  // Per Veo guidelines, create a new instance right before the call
  const ai = getGenAI();
  const truncatedPrompt = prompt.length > MAX_FLASH_PROMPT_LENGTH ? prompt.substring(0, MAX_FLASH_PROMPT_LENGTH) : prompt;

  const payload: {
      model: string;
      prompt: string;
      image?: { imageBytes: string; mimeType: string; };
      config: any;
  } = {
    model: 'veo-3.1-fast-generate-preview',
    prompt: truncatedPrompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  };
  
  if (image) {
      payload.image = {
          imageBytes: image.imageBytes,
          mimeType: image.mimeType
      };
  }

  let operation = await ai.models.generateVideos(payload);
  return operation;
};

export const checkVideoStatus = async (operation: any) => {
    // Per Veo guidelines, create a new instance right before the call
    const ai = getGenAI();
    const updatedOperation = await ai.operations.getVideosOperation({ operation: operation });
    return updatedOperation;
}