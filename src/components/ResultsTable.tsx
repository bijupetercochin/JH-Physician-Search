import React, { useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Copy, Check, FileText, ExternalLink, User, ChevronDown, ChevronUp, Info } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { PhysicianData } from '../types';
import { cn } from '../utils/cn';

interface ResultsTableProps {
  data: PhysicianData[];
}

export function ResultsTable({ data }: ResultsTableProps) {
  const [copied, setCopied] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  if (data.length === 0) return null;

  const toggleRow = (idx: number) => {
    setExpandedRows(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const formatNotes = (notes: string) => {
    if (notes === 'Not Available') return notes;
    
    // Split by lines and bold headers (lines ending with colon or starting with specific keywords)
    return notes.split('\n').map((line, i) => {
      const isHeader = line.includes(':') && line.split(':')[0].length < 50;
      if (isHeader) {
        const [header, ...rest] = line.split(':');
        return (
          <div key={i} className="mt-2 first:mt-0">
            <span className="font-bold text-slate-900">{header}:</span>
            {rest.join(':')}
          </div>
        );
      }
      return <div key={i}>{line}</div>;
    });
  };

  const handleDownloadJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'physician_data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCSV = () => {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'physician_data.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Physicians");
    XLSX.writeFile(wb, "physician_data.xlsx");
  };

  const handleCopyTable = () => {
    const tsv = Papa.unparse(data, { delimiter: '\t' });
    navigator.clipboard.writeText(tsv).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Extracted Data</h2>
          <p className="text-sm text-slate-500">{data.length} physicians processed</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleCopyTable}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            onClick={handleDownloadJSON}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileJson className="w-4 h-4" />
            JSON
          </button>
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={handleDownloadExcel}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 font-medium">Physician Name</th>
              <th className="px-6 py-4 font-medium">NPI</th>
              <th className="px-6 py-4 font-medium">Institution</th>
              <th className="px-6 py-4 font-medium">Department</th>
              <th className="px-6 py-4 font-medium">Address</th>
              <th className="px-6 py-4 font-medium">Location</th>
              <th className="px-6 py-4 font-medium">Email</th>
              <th className="px-6 py-4 font-medium">Phone</th>
              <th className="px-6 py-4 font-medium">Role</th>
              <th className="px-6 py-4 font-medium">Interest</th>
              <th className="px-6 py-4 font-medium">Sources</th>
              <th className="px-6 py-4 font-medium min-w-[500px]">Additional Notes</th>
              <th className="px-6 py-4 font-medium">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data.map((physician, idx) => (
              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-900 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex-shrink-0 overflow-hidden border border-slate-200">
                      {physician.headshotUrl !== 'Not Available' ? (
                        <img 
                          src={physician.headshotUrl} 
                          alt={physician.physicianName} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.parentElement!.innerHTML = '<div class="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <User className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <span>{physician.physicianName}</span>
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-xs">
                  <div className="flex items-center gap-1.5">
                    {physician.npi}
                    {physician.npiVerified && (
                      <Check className="w-3.5 h-3.5 text-emerald-500" title="Verified on NPPES Registry" />
                    )}
                    {physician.npi !== 'Not Available' && (
                      <a 
                        href={`https://npiregistry.cms.hhs.gov/registry-search/results?npi=${physician.npi}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-800"
                        title="View on NPPES Registry"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">{physician.institutionName}</td>
                <td className="px-6 py-4">{physician.department}</td>
                <td className="px-6 py-4">{physician.streetAddress}</td>
                <td className="px-6 py-4 whitespace-nowrap text-xs">
                  {physician.city}, {physician.state}
                </td>
                <td className="px-6 py-4">
                  {physician.email !== 'Not Available' ? (
                    <div className="flex items-center gap-1.5">
                      <a href={`mailto:${physician.email}`} className="text-indigo-600 hover:underline">
                        {physician.email}
                      </a>
                      {physician.emailSourceUrl !== 'Not Available' && (
                        <a 
                          href={physician.emailSourceUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-indigo-600 transition-colors"
                          title={`Source: ${physician.emailSourceUrl}`}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {physician.emailStatus === 'direct' && (
                        <Check className="w-3.5 h-3.5 text-emerald-500" title="Directly found email" />
                      )}
                      {physician.emailStatus === 'inferred' && (
                        <Info className="w-3.5 h-3.5 text-amber-500" title="Inferred from institutional pattern" />
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-400 italic">Not Available</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{physician.phone}</td>
                <td className="px-6 py-4">{physician.clinicalRole}</td>
                <td className="px-6 py-4 max-w-md" title={physician.clinicalInterest}>
                  {physician.clinicalInterest}
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-2">
                    {physician.sourceUrls.map((url, sIdx) => (
                      <a
                        key={sIdx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-md transition-colors"
                        title={url}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ))}
                    {physician.sourceUrls.length === 0 && (
                      <span className="text-slate-400 italic text-xs">None</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-xs min-w-[500px] max-w-4xl">
                  <div className={cn(
                    "relative transition-all duration-300 ease-in-out overflow-hidden",
                    expandedRows[idx] ? "max-h-[1000px]" : "max-h-20"
                  )}>
                    <div className="whitespace-pre-wrap text-slate-600 leading-relaxed">
                      {formatNotes(physician.additionalNotes)}
                    </div>
                    {!expandedRows[idx] && physician.additionalNotes.length > 100 && (
                      <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-white to-transparent pointer-events-none" />
                    )}
                  </div>
                  {physician.additionalNotes.length > 100 && (
                    <button
                      onClick={() => toggleRow(idx)}
                      className="mt-2 flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
                    >
                      {expandedRows[idx] ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          Show More
                        </>
                      )}
                    </button>
                  )}
                </td>
                <td className="px-6 py-4 text-xs max-w-md" title={physician.additionalRemarks}>
                  {physician.additionalRemarks}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
