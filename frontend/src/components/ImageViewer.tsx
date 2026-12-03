import React, { useState } from 'react';
import {
  ScanLine,
  Layers,
  Flame,
  Columns2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  SunMedium,
  Contrast,
  AlertTriangle,
  ImageOff,
  LayoutGrid,
} from 'lucide-react';
import { PathologyFinding, GroundingData } from '../types';
import { MriSlicePanel } from '../utils/niftiMultiSlice';

interface ImageViewerProps {
  grounding?: GroundingData;
  findings: PathologyFinding[];
  modality: string;
  mriPanels?: MriSlicePanel[];
}

export const ImageViewer: React.FC<ImageViewerProps> = ({
  grounding,
  findings,
  modality,
  mriPanels = [],
}) => {
  const hasQuadMri = mriPanels.length >= 2;
  const [viewMode, setViewMode] = useState<'quad' | 'annotated' | 'heatmap' | 'split'>('annotated');

  React.useEffect(() => {
    if (grounding?.annotated_image_b64) {
      setViewMode('annotated');
    } else if (mriPanels.length >= 2) {
      setViewMode('quad');
    }
  }, [mriPanels.length, grounding?.annotated_image_b64]);
  const [zoom, setZoom] = useState<number>(1);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const hasAnnotated = Boolean(grounding?.annotated_image_b64);
  const hasHeatmap = Boolean(grounding?.heatmap_image_b64);
  const criticalCount = findings.filter((f) => f.is_critical).length;

  const filterStyle = {
    transform: `scale(${zoom})`,
    filter: `brightness(${brightness}%) contrast(${contrast}%)`,
  };

  const resetControls = () => {
    setZoom(1);
    setBrightness(100);
    setContrast(100);
  };

  return (
    <div
      className={`${isFullscreen
        ? 'fixed inset-0 z-50 bg-slate-100 p-6 flex flex-col'
        : 'bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col h-full'
        }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 mb-3 gap-2">
        <div className="flex items-center space-x-2">
          <ScanLine className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-display font-bold text-slate-900">
            PACS Grounded Scan Viewer
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono">
            {modality}
          </span>
          {criticalCount > 0 && (
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1 font-semibold">
              <AlertTriangle className="w-3 h-3" />
              {criticalCount} Critical
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
            {hasQuadMri && (
              <button
                onClick={() => setViewMode('quad')}
                className={`px-3 py-1 rounded-full flex items-center gap-1 transition-all ${
                  viewMode === 'quad'
                    ? 'bg-white text-[#292524] font-medium shadow-2xs'
                    : 'text-[#78716C] hover:text-[#292524]'
                }`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span>4 Side-by-Side</span>
              </button>
            )}
            <button
              onClick={() => setViewMode('annotated')}
              disabled={!hasAnnotated}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all disabled:opacity-40 ${viewMode === 'annotated'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Layers className="w-3 h-3" />
              <span>Boxes</span>
            </button>
            <button
              onClick={() => setViewMode('heatmap')}
              disabled={!hasHeatmap}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all disabled:opacity-40 ${viewMode === 'heatmap'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Flame className="w-3 h-3" />
              <span>Heatmap</span>
            </button>
            <button
              onClick={() => setViewMode('split')}
              disabled={!hasAnnotated || !hasHeatmap}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all disabled:opacity-40 ${viewMode === 'split'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Columns2 className="w-3 h-3" />
              <span>Split</span>
            </button>
          </div>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Viewport'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Diagnostic Black Viewport inside Light Card (true radiological contrast) */}
      <div
        className={`relative flex-1 bg-[#090d14] rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center ${isFullscreen ? 'min-h-0' : 'min-h-[360px] max-h-[500px]'
          }`}
      >
        {viewMode === 'quad' && hasQuadMri ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 w-full h-full p-3 items-center">
            {mriPanels.slice(0, 4).map((panel) => (
              <div
                key={panel.id}
                className="relative flex flex-col items-center justify-between bg-black rounded-2xl border border-stone-700/80 overflow-hidden h-full min-h-[160px]"
              >
                <div className="w-full px-2.5 py-1.5 bg-[#1f1c19] border-b border-stone-800 flex items-center justify-between gap-1 z-10">
                  <span className="text-[10px] font-semibold text-[#FFE4E1] truncate">
                    {panel.title}
                  </span>
                  <span className="text-[9px] font-mono text-stone-400 flex-shrink-0">
                    {panel.subtitle}
                  </span>
                </div>
                <div className="flex-1 w-full flex items-center justify-center overflow-hidden p-1.5">
                  <img
                    src={panel.dataUrl}
                    alt={panel.title}
                    className={`${
                      isFullscreen ? 'max-h-[65vh]' : 'max-h-[360px]'
                    } w-full object-contain transition-transform duration-150`}
                    style={filterStyle}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : !hasAnnotated && !hasHeatmap ? (
          <div className="text-center p-8 text-slate-400 space-y-2">
            <ImageOff className="w-10 h-10 mx-auto text-slate-500" />
            <p className="text-sm font-medium text-slate-200">Scan Preview Unavailable</p>
            <p className="text-xs max-w-xs mx-auto text-slate-400">
              This legacy snapshot predates scan persistence. New studies retain full overlays.
            </p>
          </div>
        ) : viewMode === 'split' && hasAnnotated && hasHeatmap ? (
          <div className="grid grid-cols-2 gap-2 w-full h-full p-2">
            <div className="relative flex flex-col items-center justify-center bg-black rounded-lg border border-slate-800 overflow-hidden">
              <span className="absolute top-2 left-2 text-[10px] bg-black/80 px-2 py-0.5 rounded text-slate-200 z-10 border border-slate-700">
                Localization Overlay
              </span>
              <img
                src={`data:image/png;base64,${grounding?.annotated_image_b64}`}
                alt="Bounding box projection"
                className="max-h-[450px] w-auto object-contain transition-transform duration-150"
                style={filterStyle}
              />
            </div>
            <div className="relative flex flex-col items-center justify-center bg-black rounded-lg border border-slate-800 overflow-hidden">
              <span className="absolute top-2 left-2 text-[10px] bg-black/80 px-2 py-0.5 rounded text-amber-200 z-10 border border-slate-700">
                Attention Salience
              </span>
              <img
                src={`data:image/png;base64,${grounding?.heatmap_image_b64}`}
                alt="Attention heatmap"
                className="max-h-[450px] w-auto object-contain transition-transform duration-150"
                style={filterStyle}
              />
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center p-2">
            <img
              src={`data:image/png;base64,${viewMode === 'heatmap' && hasHeatmap
                ? grounding?.heatmap_image_b64
                : grounding?.annotated_image_b64
                }`}
              alt="Medical Scan Visualization"
              className={`${isFullscreen ? 'max-h-[75vh]' : 'max-h-[460px]'
                } w-auto object-contain rounded transition-transform duration-150`}
              style={filterStyle}
            />
          </div>
        )}

        {(hasAnnotated || hasHeatmap || hasQuadMri) && (
          <div className="absolute bottom-3 right-3 flex items-center space-x-1 bg-white/95 px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-md">
            <button
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
              className="p-1 text-slate-700 hover:text-teal-700"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-slate-800 w-10 text-center tabular-nums font-semibold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
              className="p-1 text-slate-700 hover:text-teal-700"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={resetControls}
              className="p-1 text-teal-700 hover:text-teal-900 ml-1 border-l border-slate-200 pl-2"
              title="Reset Zoom & Windowing"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Windowing Sliders + Legend */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" />
            <span>Critical</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
            <span>High (≥80%)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-yellow-400 inline-block" />
            <span>Moderate</span>
          </div>
        </div>

        {(hasAnnotated || hasHeatmap || hasQuadMri) && (
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5">
              <SunMedium className="w-3.5 h-3.5 text-teal-700" />
              <input
                type="range"
                min={60}
                max={160}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-16 accent-teal-700 cursor-pointer"
                title={`Brightness: ${brightness}%`}
              />
            </label>
            <label className="flex items-center gap-1.5">
              <Contrast className="w-3.5 h-3.5 text-teal-700" />
              <input
                type="range"
                min={60}
                max={180}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-16 accent-teal-700 cursor-pointer"
                title={`Contrast: ${contrast}%`}
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
