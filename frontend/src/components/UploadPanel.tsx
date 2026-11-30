import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileCheck2,
  Scan,
  Sparkles,
  Search,
  Loader2,
  X,
} from 'lucide-react';

import {
  buildFourMriSlicePanels,
  detectMriSequenceTag,
  isNiftiFile,
  MriSlicePanel,
  sequencePriority,
} from '../utils/niftiMultiSlice';

interface UploadPanelProps {
  onAnalyze: (formData: FormData, mriPanels?: MriSlicePanel[]) => void;
  isLoading: boolean;
  selectedModality?: string;
  onModalityChange?: (modality: string) => void;
}

interface PresetCase {
  label: string;
  modality: string;
  patientId: string;
  age: string;
  gender: string;
  symptoms: string;
  history: string;
}

const CLINICAL_PRESETS: PresetCase[] = [
  {
    label: 'Pneumonia (Chest X-Ray)',
    modality: 'X-Ray (Chest)',
    patientId: 'PT-2026-8914',
    age: '58',
    gender: 'Female',
    symptoms:
      'High-grade fever (38.9°C) with chills x 4 days, persistent productive cough, right-sided pleuritic chest pain.',
    history: 'Type 2 Diabetes Mellitus, non-smoker, no prior thoracic surgery.',
  },
  {
    label: 'Bone Fracture (Any X-Ray)',
    modality: 'X-Ray (Bone / Fracture)',
    patientId: 'PT-2026-4510',
    age: '34',
    gender: 'Male',
    symptoms:
      'Acute trauma after fall on outstretched limb; focal swelling, tenderness, and inability to bear weight or move joint.',
    history: 'No prior orthopedic implants or bone disease; tetanus up to date.',
  },
  {
    label: 'Brain Lesion (MRI)',
    modality: 'MRI',
    patientId: 'PT-2026-3401',
    age: '42',
    gender: 'Female',
    symptoms:
      'Progressive morning headaches x 3 weeks with nausea, right visual field blurring, focal weakness.',
    history: 'History of mild migraine; no prior neurosurgical intervention.',
  },
  {
    label: 'Lung Nodule (CT)',
    modality: 'CT',
    patientId: 'PT-2026-1188',
    age: '62',
    gender: 'Male',
    symptoms: 'Mild exertional dyspnea and dry cough for 2 months. Denies hemoptysis.',
    history: 'Former smoker (25 pack-years), mild essential hypertension.',
  },
  {
    label: 'Gallstone (Ultrasound)',
    modality: 'Ultrasound',
    patientId: 'PT-2026-6120',
    age: '46',
    gender: 'Female',
    symptoms:
      'Episodic colicky RUQ abdominal pain radiating to right back ~45 mins post fatty meals.',
    history: 'BMI 29.4, no prior abdominal surgery or jaundice.',
  },
];

export const UploadPanel: React.FC<UploadPanelProps> = ({
  onAnalyze,
  isLoading,
  selectedModality,
  onModalityChange,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [mriVolumeFiles, setMriVolumeFiles] = useState<File[]>([]);
  const [mriPanels, setMriPanels] = useState<MriSlicePanel[]>([]);
  const [isExtractingSlices, setIsExtractingSlices] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modality, setModality] = useState<string>(selectedModality || 'X-Ray');
  const [patientId, setPatientId] = useState<string>('PT-2026-8914');
  const [age, setAge] = useState<string>('58');
  const [gender, setGender] = useState<string>('Female');
  const [symptoms, setSymptoms] = useState<string>(CLINICAL_PRESETS[0].symptoms);
  const [clinicalHistory, setClinicalHistory] = useState<string>(CLINICAL_PRESETS[0].history);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectedModality && selectedModality !== modality) {
      setModality(selectedModality);
    }
  }, [selectedModality]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const isRaster = /\.(png|jpg|jpeg|webp|bmp)$/i.test(file.name);
    if (!isRaster) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const autoRouteModalityFromFile = (selectedFile: File) => {
    const lower = selectedFile.name.toLowerCase();
    if (lower.endsWith('.nii') || lower.endsWith('.nii.gz') || lower.endsWith('.nrrd')) {
      if (/(flair|t1ce|t1|t2|dwi|adc|brats|mri|brain|spine)/.test(lower)) {
        handleModalitySelect('MRI');
      } else if (/(ct|luna|chest_ct|head_ct)/.test(lower)) {
        handleModalitySelect('CT');
      }
    }
  };

  const applyPreset = (preset: PresetCase) => {
    setModality(preset.modality);
    onModalityChange?.(preset.modality);
    setPatientId(preset.patientId);
    setAge(preset.age);
    setGender(preset.gender);
    setSymptoms(preset.symptoms);
    setClinicalHistory(preset.history);
  };

  const handleModalitySelect = (value: string) => {
    setModality(value);
    onModalityChange?.(value);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleIncomingFiles = async (fileList: FileList) => {
    const picked = Array.from(fileList);
    if (picked.length === 0) return;

    const niftis = picked.filter(isNiftiFile).sort((a, b) => sequencePriority(a.name) - sequencePriority(b.name));
    if (niftis.length > 0) {
      const primary = niftis[0];
      setFile(primary);
      setMriVolumeFiles(niftis);
      autoRouteModalityFromFile(primary);
      setIsExtractingSlices(true);
      try {
        const panels = await buildFourMriSlicePanels(niftis);
        setMriPanels(panels);
      } catch (err) {
        console.warn('Could not extract local NIfTI multi-slice preview:', err);
        setMriPanels([]);
      } finally {
        setIsExtractingSlices(false);
      }
      return;
    }

    const first = picked[0];
    setFile(first);
    setMriVolumeFiles([]);
    setMriPanels([]);
    autoRouteModalityFromFile(first);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleIncomingFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void handleIncomingFiles(e.target.files);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('modality', modality);
    formData.append('patient_id', patientId || 'PT-UNKNOWN');
    if (age) formData.append('age', age);
    if (gender) formData.append('gender', gender);
    const seqNote =
      mriVolumeFiles.length > 1
        ? ` [Sequences loaded: ${mriVolumeFiles.map((f) => detectMriSequenceTag(f.name)).join(', ')}]`
        : '';
    if (symptoms) formData.append('symptoms', `${symptoms}${seqNote}`);
    if (clinicalHistory) formData.append('clinical_history', clinicalHistory);

    onAnalyze(formData, mriPanels.length > 0 ? mriPanels : undefined);
  };

  return (
    <div className="bg-white rounded-[2rem] border border-stone-200/80 p-6 shadow-soft">
      <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#FFE4E1] flex items-center justify-center text-[#292524]">
            <Scan className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#292524]">
              Study ingestion &amp; acquisition
            </h2>
            <p className="text-[11px] text-[#78716C]">
              NIfTI (.nii / .nii.gz), NRRD, DICOM (.dcm), TIFF, PNG, JPG
            </p>
          </div>
        </div>
        <span className="text-[10px] px-3 py-1 rounded-full bg-[#EFEDF4] text-[#292524] font-mono font-medium">
          Stage 1 / 8
        </span>
      </div>

      {/* Quick-Fill Clinical Presets */}
      <div className="mb-4">
        <div className="flex items-center gap-1.5 text-[11px] text-[#78716C] mb-1.5">
          <Sparkles className="w-3 h-3 text-[#e07a73]" />
          <span>Quick-fill patient presets:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CLINICAL_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-all ${
                modality === preset.modality && patientId === preset.patientId
                  ? 'bg-[#FFB7B2]/50 border-[#FFB7B2] text-[#292524] font-semibold'
                  : 'bg-[#FDFCF8] border-stone-200 text-[#78716C] hover:text-[#292524] hover:border-stone-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-3xl p-5 text-center cursor-pointer transition-all ${
            isDragOver
              ? 'border-[#FFB7B2] bg-[#FFE4E1]/40'
              : file
              ? 'border-emerald-300 bg-[#E8EFE8]/60'
              : 'border-stone-200 hover:border-[#FFB7B2] bg-[#FDFCF8]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".dcm,.dicom,.ima,.nii,.nii.gz,.nrrd,.png,.jpg,.jpeg,.tif,.tiff,.webp,.bmp"
            onChange={handleFileChange}
            className="hidden"
          />

          {file ? (
            <div className="space-y-3 text-left">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Scan preview"
                      className="w-14 h-14 rounded-2xl object-cover border border-stone-200 bg-black flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[#E8EFE8] border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                      <FileCheck2 className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#292524] truncate">
                      {mriVolumeFiles.length > 1
                        ? `${mriVolumeFiles.length} MRI sequences loaded (${mriVolumeFiles
                            .map((f) => detectMriSequenceTag(f.name))
                            .join(', ')})`
                        : file.name}
                    </p>
                    <p className="text-[11px] text-[#78716C] tabular-nums">
                      {(file.size / 1024 / 1024 >= 1
                        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                        : `${(file.size / 1024).toFixed(1)} KB`)}{' '}
                      ·{' '}
                      {isExtractingSlices
                        ? 'Extracting 4 side-by-side MRI views...'
                        : mriPanels.length >= 4
                        ? '4 side-by-side MRI slices ready'
                        : /\.(nii|nii\.gz|nrrd)$/i.test(file.name)
                        ? '3D Volume (Auto Key-Slice)'
                        : 'Ready for inference'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setMriVolumeFiles([]);
                    setMriPanels([]);
                  }}
                  className="p-1.5 rounded-full text-[#78716C] hover:text-rose-700 hover:bg-[#FFE4E1]"
                  title="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {mriPanels.length >= 4 && (
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-emerald-200/70">
                  {mriPanels.slice(0, 4).map((panel) => (
                    <div
                      key={panel.id}
                      className="bg-black rounded-xl overflow-hidden border border-stone-700/60"
                    >
                      <img
                        src={panel.dataUrl}
                        alt={panel.title}
                        className="w-full h-14 object-contain bg-black"
                      />
                      <div className="px-1.5 py-0.5 bg-[#292524] text-[9px] text-[#FDFCF8] font-mono truncate text-center">
                        {panel.title}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center py-2">
              <div className="w-11 h-11 rounded-full bg-[#FFE4E1] flex items-center justify-center text-[#292524] mb-2.5">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#292524]">
                Drop medical scan here or <span className="text-[#e07a73] underline">browse</span>
              </p>
              <p className="text-[11px] text-[#78716C] mt-1">
                Supports .nii, .nii.gz, .nrrd, DICOM (.dcm/.ima), 16-bit TIFF, PNG, JPG, WebP
              </p>
            </div>
          )}
        </div>

        {/* Modality & Demographics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#292524] mb-1">
              Imaging modality
            </label>
            <select
              value={modality}
              onChange={(e) => handleModalitySelect(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-full px-3.5 py-2 text-xs text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
            >
              <option value="X-Ray">X-Ray (Auto: Chest &amp; Bone)</option>
              <option value="X-Ray (Chest)">X-Ray (Chest) — BioViL-T</option>
              <option value="X-Ray (Bone / Fracture)">X-Ray (Bone / Fracture — Any Body Part)</option>
              <option value="CT">CT Scan — BiomedCLIP</option>
              <option value="MRI">MRI Scan — BiomedCLIP</option>
              <option value="Ultrasound">Ultrasound — BiomedCLIP</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#292524] mb-1">
              Patient ID (anonymized)
            </label>
            <input
              type="text"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="PT-2026-001"
              className="w-full bg-stone-50 border border-stone-200 rounded-full px-3.5 py-2 text-xs text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2] font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#292524] mb-1">
              Age (years)
            </label>
            <input
              type="number"
              min="0"
              max="125"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-full px-3.5 py-2 text-xs text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2] tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#292524] mb-1">
              Biological sex
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-full px-3.5 py-2 text-xs text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Unknown">Unknown</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#292524] mb-1">
            Presenting clinical symptoms
          </label>
          <textarea
            rows={2}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#292524] mb-1">
            Prior clinical history &amp; risk factors
          </label>
          <textarea
            rows={2}
            value={clinicalHistory}
            onChange={(e) => setClinicalHistory(e.target.value)}
            className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !file}
          className={`w-full py-3.5 px-5 rounded-full font-medium text-sm flex items-center justify-center gap-2 transition-all ${
            isLoading
              ? 'bg-[#FFE4E1] text-[#292524] cursor-not-allowed'
              : !file
              ? 'bg-stone-100 text-[#78716C] cursor-not-allowed'
              : 'bg-[#292524] hover:bg-stone-800 text-[#FDFCF8] shadow-soft hover:scale-[1.01]'
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#292524]" />
              <span>Executing 8-stage evidence chain...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4 text-[#FFB7B2]" />
              <span>{file ? 'Run grounded clinical analysis' : 'Select a scan file first'}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
