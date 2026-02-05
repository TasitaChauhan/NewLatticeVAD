
import React, { useRef } from 'react';

interface AudioUploaderProps {
	onAnalyze?: (base64: string) => void;
	disabled?: boolean;
}

export const AudioUploader: React.FC<AudioUploaderProps> = ({ onAnalyze, disabled }) => {
	const inputRef = useRef<HTMLInputElement | null>(null);

	const handleFile = (file: File) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = reader.result as string;
			// result is like: data:audio/mpeg;base64,AAA...
			const commaIndex = result.indexOf(',');
			const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : result;
			if (onAnalyze) onAnalyze(base64);
		};
		reader.readAsDataURL(file);
	};

	return (
		<div className="space-y-3">
			<label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] mb-2 block">
				1. Upload Audio (mp3)
			</label>
			<div className="flex items-center gap-3">
				<input
					ref={inputRef}
					type="file"
					accept="audio/*"
					disabled={disabled}
					onChange={(e) => {
						const f = e.target.files?.[0];
						if (f) handleFile(f);
					}}
					className="text-sm text-slate-400"
				/>
				<button
					type="button"
					onClick={() => inputRef.current?.click()}
					disabled={disabled}
					className="py-2 px-3 bg-slate-800 text-xs rounded text-slate-300 border border-slate-700"
				>
					Browse
				</button>
			</div>
			<div className="text-[10px] text-slate-500">Selecting a file will convert it to base64 and start analysis.</div>
		</div>
	);
};

export default AudioUploader;
