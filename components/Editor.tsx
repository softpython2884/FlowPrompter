import React from 'react';
import { Play } from 'lucide-react';

interface EditorProps {
  value: string;
  onChange: (val: string) => void;
  onStart: () => void;
}

const Editor: React.FC<EditorProps> = ({ value, onChange, onStart }) => {
  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto p-6">
      <header className="mb-8 mt-4">
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400 mb-2">
          FlowPrompter
        </h1>
        <p className="text-zinc-400">
          Collez votre texte ci-dessous. Nous utiliserons l'IA pour suivre votre voix et faire défiler le texte automatiquement.
        </p>
      </header>

      <div className="flex-1 flex flex-col gap-4">
        <textarea
          className="flex-1 w-full bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-lg leading-relaxed text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none shadow-2xl transition-all"
          placeholder="Entrez votre discours ici..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
        />
        
        <div className="flex justify-end pb-6">
          <button
            onClick={onStart}
            disabled={value.trim().length === 0}
            className={`
              flex items-center gap-2 px-8 py-4 rounded-full font-bold text-lg transition-all transform hover:scale-105 active:scale-95
              ${value.trim().length === 0 
                ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'}
            `}
          >
            <Play className="w-5 h-5 fill-current" />
            Commencer la présentation
          </button>
        </div>
      </div>
    </div>
  );
};

export default Editor;