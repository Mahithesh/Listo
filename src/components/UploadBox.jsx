import { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, Loader2, Sparkles, Camera } from 'lucide-react';
import useStore from '../store/useStore';
import { useNavigate } from 'react-router-dom';

export default function UploadBox() {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const navigate = useNavigate();
  
  const uploadStatus = useStore((state) => state.uploadStatus);
  const processUpload = useStore((state) => state.processUpload);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current.click();
  };

  const onCameraClick = (e) => {
    e.stopPropagation();
    cameraInputRef.current.click();
  };

  const handleProcess = async () => {
    if (!file) return;
    const success = await processUpload(file);
    if (success) {
      navigate('/cart');
    }
  };

  if (uploadStatus !== 'idle') {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center min-h-[300px]">
        {uploadStatus === 'uploading' && (
          <>
            <div className="relative">
              <div className="w-16 h-16 border-4 border-slate-100 rounded-full"></div>
              <div className="w-16 h-16 border-4 border-primary-500 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
              <UploadCloud className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary-500" size={24} />
            </div>
            <h3 className="mt-6 text-xl font-bold text-slate-800">Uploading your list...</h3>
            <p className="mt-2 text-slate-500">Just a moment while we secure your file.</p>
          </>
        )}
        {uploadStatus === 'parsing' && (
          <>
            <div className="relative">
               <div className="w-20 h-20 bg-gradient-to-r from-primary-400 to-indigo-500 rounded-2xl animate-pulse flex items-center justify-center shadow-lg shadow-primary-500/30">
                 <Sparkles className="text-white animate-bounce" size={32} />
               </div>
            </div>
            <h3 className="mt-6 text-xl font-bold text-slate-800 bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-indigo-600">
              AI is reading your items
            </h3>
            <p className="mt-2 text-slate-500">We are matching your handwritten notes to the shop's inventory...</p>
            
            {/* Shimmer items simulation */}
            <div className="w-full max-w-xs mt-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 items-center">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 animate-pulse"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-slate-100 rounded animate-pulse w-3/4"></div>
                    <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {uploadStatus === 'done' && (
          <div className="animate-in zoom-in duration-300">
            <CheckCircle2 className="w-20 h-20 text-primary-500 mx-auto" />
            <h3 className="mt-6 text-2xl font-bold text-slate-800">List Processed!</h3>
            <p className="mt-2 text-slate-500">Redirecting to cart...</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-6 md:p-10 border border-slate-100 shadow-sm relative overflow-hidden">
      {/* Decorative background blob */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary-50 rounded-full blur-3xl opacity-50 z-0"></div>
      
      <div className="relative z-10">
        <div className="text-center mb-8">
          <div className="bg-primary-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-3">
            <Sparkles className="text-primary-600" size={28} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Upload Grocery List</h2>
          <p className="text-slate-500 mt-2">Let our AI instantly match your handwritten list or notes with the store's inventory.</p>
        </div>

        <div 
          className={`relative border-2 border-dashed rounded-2xl p-6 md:p-8 text-center transition-colors
            ${dragActive ? 'border-primary-500 bg-primary-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100/50'}
            ${file ? 'border-primary-200 bg-primary-50/50' : ''}
          `}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input 
            ref={fileInputRef} 
            type="file" 
            className="hidden" 
            accept="image/*,.pdf"
            onChange={handleChange} 
          />
          <input 
            ref={cameraInputRef} 
            type="file" 
            className="hidden" 
            accept="image/*"
            capture="environment"
            onChange={handleChange} 
          />
          
          {!file ? (
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center">
              <div 
                className="flex flex-col items-center cursor-pointer p-4 rounded-xl hover:bg-white/60 transition-colors w-full" 
                onClick={onButtonClick}
              >
                <div className="bg-white p-4 rounded-full shadow-sm mb-3">
                  <UploadCloud className="text-primary-500" size={28} />
                </div>
                <p className="text-slate-700 font-semibold">Upload file</p>
                <p className="text-slate-500 text-sm mt-1">Image or PDF</p>
              </div>

              <div className="hidden sm:block w-px h-24 bg-slate-200"></div>
              <div className="sm:hidden w-full h-px bg-slate-200 relative">
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-50 px-2 text-xs font-medium text-slate-400">OR</span>
              </div>

              <div 
                className="flex flex-col items-center cursor-pointer p-4 rounded-xl hover:bg-white/60 transition-colors w-full"
                onClick={onCameraClick}
              >
                <div className="bg-white p-4 rounded-full shadow-sm mb-3">
                  <Camera className="text-primary-500" size={28} />
                </div>
                <p className="text-slate-700 font-semibold">Take photo</p>
                <p className="text-slate-500 text-sm mt-1">Use your camera</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-full shadow-sm mb-4 text-primary-600">
                <FileText size={32} />
              </div>
              <p className="text-slate-900 font-bold max-w-[200px] truncate">{file.name}</p>
              <p className="text-slate-500 text-sm mt-1 mb-4">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              <button 
                onClick={(e) => { e.stopPropagation(); setFile(null); }}
                className="text-sm font-medium text-red-500 hover:text-red-700"
              >
                Remove file
              </button>
            </div>
          )}
        </div>

        {file && (
          <button 
            onClick={handleProcess}
            className="w-full mt-6 bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 px-6 rounded-xl transition-all hover-lift flex items-center justify-center gap-2 shadow-lg shadow-primary-600/20"
          >
            Process List <Sparkles size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
