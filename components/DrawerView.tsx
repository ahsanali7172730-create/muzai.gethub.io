import React, { useState, useRef, useEffect } from 'react';
import { generateFromDrawing } from '../services/geminiService';
import Loader from './Loader';

const COLORS = ['#FFFFFF', '#EF4444', '#22C55E', '#3B82F6', '#EAB308', '#000000'];

const DrawerView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#FFFFFF');
  const [lineWidth, setLineWidth] = useState(10);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Resize canvas to fit container
    const resizeCanvas = () => {
        if(canvasRef.current && canvasRef.current.parentElement) {
            canvasRef.current.width = canvasRef.current.parentElement.offsetWidth;
            canvasRef.current.height = canvasRef.current.parentElement.offsetHeight;
            const context = canvasRef.current.getContext('2d');
            if (context) {
                 context.fillStyle = '#121212';
                 context.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                 context.lineCap = 'round';
                 context.strokeStyle = color;
                 context.lineWidth = lineWidth;
                 contextRef.current = context;
            }
        }
    };
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
        window.removeEventListener('resize', resizeCanvas);
    }
  }, []);

  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.strokeStyle = color;
    }
  }, [color]);

  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.lineWidth = lineWidth;
    }
  }, [lineWidth]);

  const getCoords = (event: React.MouseEvent | React.TouchEvent): [number, number] => {
    const canvas = canvasRef.current;
    if (!canvas) return [0, 0];
    const rect = canvas.getBoundingClientRect();
    if ('touches' in event) {
        return [event.touches[0].clientX - rect.left, event.touches[0].clientY - rect.top];
    }
    return [event.clientX - rect.left, event.clientY - rect.top];
  };

  const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
    const context = contextRef.current;
    if (!context) return;
    const [x, y] = getCoords(event);
    context.beginPath();
    context.moveTo(x, y);
    setIsDrawing(true);
  };

  const finishDrawing = () => {
    const context = contextRef.current;
    if (!context) return;
    context.closePath();
    setIsDrawing(false);
  };

  const draw = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const context = contextRef.current;
    if (!context) return;
    const [x, y] = getCoords(event);
    context.lineTo(x, y);
    context.stroke();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const context = contextRef.current;
    if (canvas && context) {
      context.fillStyle = '#121212';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleGenerate = async (type: 'logo' | '3d') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const imageDataUrl = canvas.toDataURL('image/png');
    
    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    const prompt = type === 'logo'
      ? 'Create a professional, modern, vector-style logo from this drawing. The logo should be clean and simple on a transparent background.'
      : 'Create a photorealistic 3D model render based on this drawing, with realistic lighting and textures.';

    try {
      const resultUrl = await generateFromDrawing(imageDataUrl, prompt);
      setGeneratedImage(resultUrl);
    } catch (e) {
      setError('Failed to generate image. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex flex-col sm:flex-row gap-4 items-center p-2 bg-ai-dark-secondary rounded-lg">
        <div className="flex gap-2">
            <span className="text-sm self-center">Color:</span>
            {COLORS.map(c => (
                <button key={c} onClick={() => setColor(c)} className={`w-6 h-6 rounded-full border-2 border-ai-dark-tertiary ${c === '#000000' ? 'bg-black' : ''}`} style={{ backgroundColor: c, outline: color === c ? '2px solid #4A90E2' : 'none' }} aria-label={`Select color ${c}`} />
            ))}
        </div>
        <div className="flex gap-2 items-center flex-1 w-full">
            <span className="text-sm self-center">Size:</span>
            <input type="range" min="1" max="50" value={lineWidth} onChange={e => setLineWidth(Number(e.target.value))} className="w-full h-2 bg-ai-dark-tertiary rounded-lg appearance-none cursor-pointer" />
        </div>
        <button onClick={clearCanvas} className="px-4 py-2 bg-ai-dark-tertiary text-white rounded-md hover:bg-slate-600">Clear</button>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-ai-dark-secondary rounded-lg overflow-hidden relative aspect-square">
            <canvas
              ref={canvasRef}
              className="w-full h-full cursor-crosshair"
              onMouseDown={startDrawing}
              onMouseUp={finishDrawing}
              onMouseLeave={finishDrawing}
              onMouseMove={draw}
              onTouchStart={startDrawing}
              onTouchEnd={finishDrawing}
              onTouchMove={draw}
            />
            <p className="absolute bottom-2 right-2 text-xs text-ai-text-secondary/50 select-none">Drawing Canvas</p>
        </div>
        <div className="bg-ai-dark-secondary rounded-lg overflow-hidden flex items-center justify-center relative aspect-square p-2">
            {isLoading && <Loader />}
            {error && <p className="text-red-500 p-4 text-center">{error}</p>}
            {generatedImage && (
              <img src={generatedImage} alt="Generated by AI" className="object-contain max-h-full max-w-full" />
            )}
            {!isLoading && !error && !generatedImage && (
              <div className="text-center text-ai-text-secondary p-4">
                <p className="text-lg font-medium">Your AI creation will appear here.</p>
              </div>
            )}
             <p className="absolute bottom-2 right-2 text-xs text-ai-text-secondary/50 select-none">Generated Image</p>
        </div>
      </div>
      
      <div className="flex gap-4 justify-center">
        <button onClick={() => handleGenerate('logo')} disabled={isLoading} className="px-6 py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none">
          Generate Logo
        </button>
        <button onClick={() => handleGenerate('3d')} disabled={isLoading} className="px-6 py-3 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover disabled:bg-ai-dark-tertiary disabled:cursor-not-allowed transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 disabled:border-0 disabled:transform-none">
          Generate 3D Model
        </button>
      </div>
    </div>
  );
};

export default DrawerView;
