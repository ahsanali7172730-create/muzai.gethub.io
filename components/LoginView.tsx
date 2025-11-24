
import React, { useState } from 'react';

interface LoginViewProps {
  onLoginSuccess: () => void;
}

// Copied from HomeView for consistency
const Logo = () => (
    <svg className="w-20 h-20 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
        <path d="M9.42169 3.00015C10.0815 3.00015 10.6558 3.44788 10.8143 4.0881L12 8.447L13.1857 4.0881C13.3442 3.44788 13.9185 3.00015 14.5783 3.00015H17.6667C18.8875 3.00015 19.7123 4.22104 19.1558 5.28913L13.2183 15.7111C12.5484 16.9242 11.4516 16.9242 10.7817 15.7111L4.84419 5.28913C4.28766 4.22104 5.11252 3.00015 6.33333 3.00015H9.42169Z"/>
        <path d="M6.33267 20.9999C5.46203 20.9999 4.86835 20.2503 5.09914 19.4123L8.14689 8.44755L5.09914 19.4123C4.86835 20.2503 5.46203 20.9999 6.33267 20.9999H17.6673C18.538 20.9999 19.1316 20.2503 18.9009 19.4123L15.8531 8.44755L18.9009 19.4123C19.1316 20.2503 18.538 20.9999 17.6673 20.9999H6.33267Z"/>
    </svg>
);


const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    setTimeout(() => {
      if (username === 'Muzamil' && password === '1122') {
        onLoginSuccess();
      } else {
        setError('Invalid username or password.');
      }
      setIsLoading(false);
    }, 500);
  };

  return (
    <div className="h-screen w-screen bg-ai-dark text-ai-text-primary flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-sm">
         <div className="w-full border-2 border-cyan-400/50 rounded-2xl p-8 shadow-[0_0_30px_rgba(34,211,238,0.3)] bg-ai-dark/50 backdrop-blur-sm">
            
            <div className="flex flex-col items-center shrink-0 mb-8">
                <Logo />
                <h1 className="text-3xl font-bold mt-4 text-ai-text-primary">Muzamil <span className="text-cyan-400">PRO</span></h1>
                <span className="bg-cyan-400 text-ai-dark font-bold text-xs rounded-full px-3 py-1 mt-2">9.6</span>
            </div>

            <form onSubmit={handleLogin}>
              <div className="mb-5">
                <label className="block text-ai-text-secondary text-sm font-semibold mb-2" htmlFor="username">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username"
                  className="w-full px-4 py-3 bg-gray-200/90 text-black rounded-lg focus:outline-none placeholder-gray-600 transition-colors"
                  required
                />
              </div>
              <div className="mb-6">
                <label className="block text-ai-text-secondary text-sm font-semibold mb-2" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-4 py-3 bg-gray-200/90 text-black rounded-lg focus:outline-none placeholder-gray-600 transition-colors"
                  required
                />
              </div>

              {error && <p className="text-red-500 text-xs italic mb-4 text-center">{error}</p>}
              
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-cyan-400 text-black font-bold rounded-lg hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 ease-in-out shadow-[0_0_15px_rgba(34,211,238,0.7)] active:scale-95"
              >
                {isLoading ? '...' : 'Login'}
              </button>
            </form>
          </div>
      </div>
    </div>
  );
};

export default LoginView;
