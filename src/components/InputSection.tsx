import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { cn } from '../utils/cn';

interface InputSectionProps {
  onProcess: (names: string[], projectName: string) => void;
  onClear: () => void;
  isProcessing: boolean;
}

export function InputSection({ onProcess, onClear, isProcessing }: InputSectionProps) {
  const [textInput, setTextInput] = useState('');
  const [projectName, setProjectName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const projects = ['JH', 'NL', 'RC'];

  const handleClear = () => {
    setTextInput('');
    setProjectName('');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClear();
  };

  const handleTextProcess = () => {
    if (!projectName) {
      setError(JSON.stringify({ error: "Please select a Project Name before processing." }, null, 2));
      return;
    }

    // Split by newlines first
    let names = textInput
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0);
    
    validateAndProcess(names);
  };

  const validateAndProcess = (names: string[]) => {
    if (!projectName) {
      setError(JSON.stringify({ error: "Please select a Project Name before processing." }, null, 2));
      return;
    }
    if (names.length === 0) {
      setError(JSON.stringify({ error: "The list is empty" }, null, 2));
      return;
    }
    if (names.length > 100) {
      setError(JSON.stringify({ error: "The list exceeds 100 names" }, null, 2));
      return;
    }
    setError(null);
    onProcess(names, projectName);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileExt = file.name.split('.').pop()?.toLowerCase();

    if (fileExt === 'csv' || fileExt === 'txt') {
      Papa.parse(file, {
        complete: (results) => {
          try {
            // Assuming one name per row, or flat array
            const names = results.data
              .flat()
              .map(String)
              .map(n => n.trim())
              .filter(n => n.length > 0);
            validateAndProcess(names);
          } catch (err) {
            setError(JSON.stringify({ error: "Failed to parse physician input. Please check file format." }, null, 2));
          }
        },
        error: () => {
          setError(JSON.stringify({ error: "Failed to parse physician input. Please check file format." }, null, 2));
        }
      });
    } else if (fileExt === 'xlsx' || fileExt === 'xls') {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const bstr = evt.target?.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
          const names = data
            .flat()
            .map(String)
            .map(n => n.trim())
            .filter(n => n.length > 0);
          validateAndProcess(names);
        } catch (err) {
          setError(JSON.stringify({ error: "Failed to parse physician input. Please check file format." }, null, 2));
        }
      };
      reader.onerror = () => {
        setError(JSON.stringify({ error: "Failed to parse physician input. Please check file format." }, null, 2));
      };
      reader.readAsBinaryString(file);
    } else {
      setError(JSON.stringify({ error: "Unsupported file format. Please upload CSV, TXT, or XLSX." }, null, 2));
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">Input Physicians</h2>
        <p className="text-sm text-slate-500">
          Enter names manually (one per line) or upload a CSV, TXT, or XLSX file. Max 100 names.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm font-mono whitespace-pre-wrap flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-bold text-slate-700">Project Name <span className="text-red-500">*</span></label>
          <div className="flex gap-2">
            {projects.map(p => (
              <button
                key={p}
                onClick={() => setProjectName(p)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold transition-all border-2",
                  projectName === p 
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100" 
                    : "bg-white border-slate-200 text-slate-500 hover:border-indigo-200"
                )}
                disabled={isProcessing}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Dr. John Doe\nDr. Jane Smith"
            className="w-full h-48 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-sm"
            disabled={isProcessing}
          />
          <div className="flex gap-3">
            <button
              onClick={handleTextProcess}
              disabled={isProcessing || !textInput.trim() || !projectName}
              className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors"
            >
              Process Text Input
            </button>
            <button
              onClick={handleClear}
              disabled={isProcessing}
              className="py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-700 rounded-xl font-medium transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        <div className={cn(
          "flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 transition-colors relative",
          !projectName ? "bg-slate-100 opacity-60 cursor-not-allowed" : "bg-slate-50 hover:bg-slate-100 cursor-pointer"
        )}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".csv,.txt,.xlsx,.xls"
            className={cn(
              "absolute inset-0 w-full h-full opacity-0",
              !projectName || isProcessing ? "cursor-not-allowed" : "cursor-pointer"
            )}
            disabled={isProcessing || !projectName}
          />
          <div className="flex flex-col items-center text-center space-y-4 pointer-events-none">
            <div className={cn(
              "w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center",
              !projectName ? "text-slate-400" : "text-indigo-600"
            )}>
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="font-medium text-slate-900">
                {!projectName ? "Select a project first" : "Click or drag file to upload"}
              </p>
              <p className="text-sm text-slate-500 mt-1">CSV, TXT, or XLSX up to 100 rows</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
}
