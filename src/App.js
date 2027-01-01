import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Download, Upload, Plus, ChevronRight, ChevronLeft, 
  Trash2, X, Search, Users, Book, BookOpen,
  CheckCircle, AlertCircle, Settings, 
  TrendingUp, Archive,
  Minus,
  Home,
  ArrowLeft,
  Copy
} from 'lucide-react';
import { PDFDocument, PDFTextField, PDFCheckBox } from 'pdf-lib';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import PowerIndex from './PowerIndex';
import RulesViewer from './components/RulesViewer';
import MagicItemWizard from './components/MagicItemWizard';
import MagicItemWizardClassic from './components/MagicItemWizardClassic';
import TokenWizard from './components/TokenWizard';
import TokenWizardDraft from './components/TokenWizardDraft';
import NPCCreator from './components/NPCCreator';
import AuthComponent from './components/AuthComponent';
import SettingsComponent from './components/Settings';
import ErrorBoundary from './components/ErrorBoundary';
import { useCharacters } from './hooks/useCharacters';
import { APP_VERSION } from './version';
import { charactersAPI } from './services/api';
import { saveSettings } from './services/settingsStorage';
import { FALLEN_FERA_2026, beginFallenFera2026Creation, isFallenFera2026, leaveFallenFera2026Creation, ANANASI_2026, ANANASI_STARTING_RANKS, BASTET_2026, BASTET_STARTING_RANKS, CORAX_2026, CORAX_STARTING_RANKS, GRONDR_2026, GRONDR_STARTING_RANKS, GURAHL_2026, GURAHL_STARTING_RANKS, RATKIN_2026, RATKIN_STARTING_RANKS, SHIFTER_CHANGING_BREEDS, applyGarouTribeFundamentals, beginAnanasi2026Creation, beginBastet2026Creation, beginGrondr2026Creation, beginGurahl2026Creation, beginRatkin2026Creation, beginCorax2026Creation, canAddGiftLevel,  canTakeAnanasiMerit, canTakeBastetMerit, canTakeGrondrMerit, changeBastetPryio, changingBreedForSubfaction, GAROU_STARTING_RANKS, GAROU_TRIBES, getAnanasiStartingRankStatus, getBastetScorches, getBastetStartingRankStatus, getBastetYava, getGarouStartingRankStatus, getGrondrStartingRankStatus, getGurahlAuspiceStatus, isAnanasi2026, isBastet2026, isBreedAvailableForTribe, isGrondr2026, isGrondrInnateBane, isGurahl2026, isRatkin2026, isCorax2026, leaveAnanasi2026Creation, leaveBastet2026Creation, leaveGrondr2026Creation, leaveGurahl2026Creation, leaveRatkin2026Creation, leaveCorax2026Creation, powerTreesForRules, updateAnanasiInnateTrees, updateBastetInnateTrees, updateBastetUmbralAffinity, updateGrondrInnateTrees, updateGurahlInnateTrees, updateRatkinInnateTrees, updateCoraxInnateTrees, canShareShifterTree } from './data/shifterRules';
import { applyGiftedKinfolkGrant, countProgressiveMerits, lastKinfolkAdjustedMeritPurchase, lastKinfolkPurchase } from './data/meritRules';

// Helper function to load PDF files (works in web, Electron, and Capacitor)
const loadPdfFile = async (filename) => {
  try {
    console.log('🔍 PDF Load Environment Check:', {
      hasElectronAPI: !!window.electronAPI,
      electronAPIKeys: window.electronAPI ? Object.keys(window.electronAPI) : 'N/A',
      isElectron: window.electronAPI ? window.electronAPI.isElectron : 'N/A',
      hasCapacitor: typeof Capacitor !== 'undefined',
      capacitorNative: typeof Capacitor !== 'undefined' ? Capacitor.isNativePlatform() : 'N/A',
      userAgent: navigator.userAgent,
      windowElectron: typeof window !== 'undefined' ? !!window.electronAPI : 'N/A',
      allWindowProps: Object.keys(window).filter(key => key.includes('electron') || key.includes('Electron'))
    });

    // Additional debug: Check if we can detect Electron environment by other means
    const isElectronUserAgent = /electron/i.test(navigator.userAgent);
    const hasProcessVersions = typeof process !== 'undefined' && process.versions && process.versions.electron;
    
    console.log('🔍 Electron Detection Debug:', {
      userAgentElectron: isElectronUserAgent,
      processVersions: hasProcessVersions,
      processElectron: hasProcessVersions ? process.versions.electron : 'N/A'
    });

    // Check if we're running in Electron
    if (window.electronAPI && window.electronAPI.isElectron && typeof window.electronAPI.loadPdfFile === 'function') {
      console.log(`📁 Loading PDF via Electron IPC: ${filename}`);
      try {
        const arrayBuffer = await window.electronAPI.loadPdfFile(filename);
        console.log(`✅ Successfully loaded PDF via Electron: ${filename}, size:`, arrayBuffer.byteLength);
        return arrayBuffer;
      } catch (electronError) {
        console.error('❌ Electron IPC failed, falling back to web fetch:', electronError);
        // Fall through to web fetch as backup
      }
    } else {
      console.log('🚫 Electron API not available or incomplete:', {
        hasElectronAPI: !!window.electronAPI,
        electronAPIType: typeof window.electronAPI,
        isElectronValue: window.electronAPI ? window.electronAPI.isElectron : 'API missing',
        hasLoadPdfFile: window.electronAPI ? typeof window.electronAPI.loadPdfFile : 'API missing'
      });
    }
    // Check if we're running in Capacitor (mobile)
    if (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform()) {
      console.log(`Loading PDF via Capacitor: ${filename}`);
      try {
        const result = await Filesystem.readFile({
          path: `public/${filename}`,
          directory: Directory.Cache
        });
        // Convert base64 to ArrayBuffer
        const base64Data = result.data;
        const binaryString = atob(base64Data);
        const arrayBuffer = new ArrayBuffer(binaryString.length);
        const uint8Array = new Uint8Array(arrayBuffer);
        for (let i = 0; i < binaryString.length; i++) {
          uint8Array[i] = binaryString.charCodeAt(i);
        }
        console.log(`Successfully loaded PDF via Capacitor: ${filename}`);
        return arrayBuffer;
      } catch (capacitorError) {
        // Fallback to web fetch for Capacitor if file not found in cache
        console.log(`Capacitor file read failed, falling back to web fetch: ${filename}`);
        const response = await fetch(`/${filename}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch PDF: ${response.status} ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        console.log(`Successfully loaded PDF via web fetch fallback: ${filename}`);
        return arrayBuffer;
      }
    } 
    else {
      // Fallback to web fetch
      const isElectronFallback = window.electronAPI && !window.electronAPI.isElectron;
      console.log(`🌐 Loading PDF via web fetch: ${filename}`, isElectronFallback ? '(Electron fallback)' : '(Web browser)');
      
      try {
        const response = await fetch(`/${filename}`);
        if (!response.ok) {
          const errorMsg = `Failed to fetch PDF: ${response.status} ${response.statusText}`;
          if (isElectronFallback) {
            throw new Error(`${errorMsg} - Electron app should use IPC, not web fetch. Check if preload.js is properly loaded.`);
          }
          throw new Error(errorMsg);
        }
        const arrayBuffer = await response.arrayBuffer();
        console.log(`✅ Successfully loaded PDF via web fetch: ${filename}`);
        return arrayBuffer;
      } catch (fetchError) {
        if (isElectronFallback) {
          console.error('❌ Web fetch failed in Electron app. This suggests the PDF template is not accessible via file:// protocol.');
          throw new Error(`PDF template not found. In Electron apps, PDFs should be loaded via IPC. Original error: ${fetchError.message}`);
        }
        throw fetchError;
      }
    }
  } catch (error) {
    console.error(`Error loading PDF file ${filename}:`, error);
    throw error;
  }
};

// Helper function to download files (works in web, Electron, and Capacitor)
const downloadFile = async (data, filename, mimeType = 'application/octet-stream') => {
  try {
    // Check if we're running in Capacitor (mobile)
    if (Capacitor.isNativePlatform()) {
      console.log(`Downloading file via Capacitor: ${filename}`);
      
      let base64Data;
      if (data instanceof ArrayBuffer || data instanceof Uint8Array) {
        // Convert ArrayBuffer/Uint8Array to base64
        const uint8Array = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
        const binaryString = Array.from(uint8Array, byte => String.fromCharCode(byte)).join('');
        base64Data = btoa(binaryString);
      } else if (typeof data === 'string') {
        // Convert string to base64
        base64Data = btoa(data);
      } else {
        throw new Error('Unsupported data type for Capacitor download');
      }
      
      await Filesystem.writeFile({
        path: filename,
        data: base64Data,
        directory: Directory.Documents
      });
      
      alert(`File saved to Documents folder: ${filename}`);
      console.log(`Successfully saved file via Capacitor: ${filename}`);
    } else {
      // Enhanced web/mobile browser download with better mobile support
      console.log(`Downloading file via web/Electron: ${filename}`);
      const blob = new Blob([data], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      
      // Add to document temporarily
      document.body.appendChild(a);
      
      // Use a small delay to ensure the element is in the DOM
      setTimeout(() => {
        try {
          a.click();
          
          // Clean up with a delay to ensure download starts
          setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }, 100);
          
          console.log(`Successfully downloaded file: ${filename}`);
        } catch (clickError) {
          console.error('Error clicking download link:', clickError);
          // Fallback: try opening in new window
          window.open(url, '_blank');
          setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }, 1000);
        }
      }, 10);
    }
  } catch (error) {
    console.error(`Error downloading file ${filename}:`, error);
    throw error;
  }
};

// Mobile-optimized button click handler
const createMobileOptimizedHandler = (handler) => {
  return async (event) => {
    // Prevent double-tap zoom and other mobile quirks
    event.preventDefault();
    event.stopPropagation();
    
    // Add visual feedback
    const button = event.currentTarget;
    let loadingModal = null; // Declare at function scope
    
    try {
      // Show loading state immediately
      button.style.opacity = '0.7';
      button.disabled = true;
      
      // For PDF exports, show a loading modal with progress info
      const isPDFExport = handler.toString().includes('pdf') || button.textContent.includes('PDF');
      
      if (isPDFExport) {
        // Create loading modal for PDF operations
        loadingModal = document.createElement('div');
        loadingModal.className = 'fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[10000]';
        loadingModal.innerHTML = `
          <div class="bg-gray-800 border border-gray-600 rounded-lg p-6 max-w-sm w-full mx-4 text-center">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <h3 class="text-lg font-semibold text-white mb-2">Generating PDF...</h3>
            <p class="text-gray-300 text-sm">Please wait, this may take a moment on mobile devices.</p>
            <div class="mt-4 bg-gray-700 rounded-full h-2">
              <div class="bg-blue-500 h-2 rounded-full transition-all duration-1000" style="width: 0%" id="pdf-progress"></div>
            </div>
          </div>
        `;
        document.body.appendChild(loadingModal);
        
        // Simulate progress for user feedback
        const progressBar = loadingModal.querySelector('#pdf-progress');
        let progress = 0;
        const progressInterval = setInterval(() => {
          progress += Math.random() * 15;
          if (progress > 90) progress = 90;
          progressBar.style.width = progress + '%';
        }, 500);
        
        // Clear progress after successful completion
        setTimeout(() => clearInterval(progressInterval), 10000);
      }
      
      // Add small delay to ensure UI updates
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Execute the actual handler
      await handler(event);
      
      // Complete progress bar if it exists
      if (loadingModal) {
        const progressBar = loadingModal.querySelector('#pdf-progress');
        progressBar.style.width = '100%';
        
        // Show success message briefly
        setTimeout(() => {
          loadingModal.querySelector('h3').textContent = 'PDF Generated!';
          loadingModal.querySelector('p').textContent = 'Your file should start downloading now.';
          
          // Remove modal after 2 seconds
          setTimeout(() => {
            if (loadingModal && loadingModal.parentNode) {
              document.body.removeChild(loadingModal);
            }
          }, 2000);
        }, 500);
      }
      
      // Show success feedback briefly on button
      button.style.backgroundColor = '#10b981'; // green
      setTimeout(() => {
        button.style.backgroundColor = '';
        button.style.opacity = '';
        button.disabled = false;
      }, 500);
      
    } catch (error) {
      console.error('Handler error:', error);
      
      // Remove loading modal if it exists
      if (loadingModal && loadingModal.parentNode) {
        loadingModal.querySelector('h3').textContent = 'Export Failed';
        loadingModal.querySelector('p').textContent = error.message || 'An error occurred during export.';
        loadingModal.querySelector('.animate-spin').className = 'h-12 w-12 text-red-500 mx-auto mb-4';
        
        setTimeout(() => {
          if (loadingModal && loadingModal.parentNode) {
            document.body.removeChild(loadingModal);
          }
        }, 3000);
      }
      
      // Show error feedback
      button.style.backgroundColor = '#ef4444'; // red
      setTimeout(() => {
        button.style.backgroundColor = '';
        button.style.opacity = '';
        button.disabled = false;
      }, 1000);
      
      throw error;
    }
  };
};

// ==========================================
// SHADOW ACCORD CHARACTER BUILDER - PHASE 8
// ==========================================

// ST-only trees and subfactions — hidden from players, accessible via ST Tools tab
const ST_ONLY_TREES = new Set([
  'nephandi', 'khan_gift', 'simba_gift', 'gurahl_gift', 'umfalla',
  'mokole_gift', 'nagah_gift', 'rokea_gift',
  'abombwe', 'mytherceria', 'ogham', 'serpentis', 'spiritus', 'thaumaturgy_rego_viridi',
]);
const ST_ONLY_SUBFACTIONS = new Set([
  'ahrimanes', 'kiasyd', 'laibon', 'lhiannan', 'senate',
  'khan', 'simba', 'gurahl', 'mokole', 'nagah', 'rokea',
]);

const ShadowAccordComplete = () => {
  // ======================
  // CORE STATE MANAGEMENT (Using cloud sync)
  // ======================
  const [currentCharacterIndex, setCurrentCharacterIndex] = useState(0);
  const [currentMode, setCurrentMode] = useState('menu');
  const [newCharacter, setNewCharacter] = useState(null);
  const [creationStep, setCreationStep] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [freebieWizardTab, setFreebieWizardTab] = useState('merits');
  const [stModeUnlocked, setStModeUnlocked] = useState(() =>
    localStorage.getItem('stModeUnlocked') === 'true' ||
    sessionStorage.getItem('stSessionUnlocked') === 'true'
  );
  const [stPasswordInput, setStPasswordInput] = useState('');
  const [stPasswordError, setStPasswordError] = useState(false);

  // Cloud features - primary character management with enhanced debugging
  const { 
    characters,
    setCharacters,
    loading: cloudLoading, 
    createCharacter: cloudCreateCharacter,
    updateCharacter: cloudUpdateCharacter,
    refreshFromCloud,
    isAuthenticated
  } = useCharacters();

  // Auto-unlock ST tools when the logged-in user's email matches the stored trusted email
  useEffect(() => {
    const stEmail = localStorage.getItem('stEmail');
    if (!stEmail || !isAuthenticated) return;
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?.email === stEmail) {
        setStModeUnlocked(true);
        localStorage.setItem('stModeUnlocked', 'true');
      }
    } catch { /* ignore parse errors */ }
  }, [isAuthenticated]);

  // Helper function to update character with cloud sync
  const updateCurrentCharacter = useCallback(async (updatedCharacter) => {
    if (currentCharacterIndex !== null && currentCharacterIndex >= 0) {
      try {
        await cloudUpdateCharacter(currentCharacterIndex, updatedCharacter);
        console.log('✅ Character updated with cloud sync:', updatedCharacter.name);
      } catch (error) {
        console.error('❌ Failed to update character with cloud sync:', error);
        // Fallback to direct state update if cloud sync fails
        setCharacters(prev => {
          const newCharacters = [...prev];
          newCharacters[currentCharacterIndex] = updatedCharacter;
          return newCharacters;
        });
      }
    }
  }, [currentCharacterIndex, cloudUpdateCharacter, setCharacters]);
  
  // Lore Search State
  const [loreSearchQuery, setLoreSearchQuery] = useState('');
  const [loreSearchResults, setLoreSearchResults] = useState([]);
  
  // Helper function to format text by replacing underscores with spaces and applying title case
  const formatDisplayText = useCallback((text) => {
    if (!text) return text;
    // Ensure text is a string, replace underscores with spaces, then apply title case
    return String(text)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, letter => letter.toUpperCase());
  }, []);
  
  // XP Tracking State
  const [xpAdjustment, setXpAdjustment] = useState({
    amount: 0,
    reason: '',
    type: 'gain' // 'gain' or 'loss'
  });
  
  // Common XP Activities State
  const [showXpDropdown, setShowXpDropdown] = useState(false);
  const [selectedXpActivities, setSelectedXpActivities] = useState([]);
  const [showCheckInDropdown, setShowCheckInDropdown] = useState(false);
  const [selectedCheckInActivities, setSelectedCheckInActivities] = useState([]);
  
  const commonXpActivities = [
    { name: 'Bathrooms', xp: 3 },
    { name: 'Set up', xp: 1 },
    { name: 'Load Truck', xp: 1 },
    { name: 'Unload Truck', xp: 1 },
    { name: 'Teardown', xp: 1 }
  ];
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showXpDropdown && !event.target.closest('.xp-dropdown')) {
        setShowXpDropdown(false);
      }
      if (showCheckInDropdown && !event.target.closest('.checkin-dropdown')) {
        setShowCheckInDropdown(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showXpDropdown, showCheckInDropdown]);
  
  // One-time migration: fix energyType on existing saved characters
  const energyTypeMigrated = useRef(false);
  useEffect(() => {
    if (energyTypeMigrated.current || !characters.length || !gameData.subfactions.length) return;
    const fixed = characters.map(char => {
      if (!char.subfaction || !char.stats || isAnanasi2026(char)) return char;
      const subfaction = gameData.subfactions.find(sf => sf.subfaction_id === char.subfaction);
      if (!subfaction?.energy_type) return char;
      const faction = gameData.factions.find(f => f.faction_id === char.faction);
      const expected = (subfaction.energy_type && subfaction.energy_type !== faction?.energy_type)
        ? subfaction.energy_type
        : faction?.energy_type;
      if (!expected || char.stats.energyType === expected) return char;
      return { ...char, stats: { ...char.stats, energyType: expected } };
    });
    energyTypeMigrated.current = true;
    if (fixed.some((c, i) => c !== characters[i])) setCharacters(fixed);
  }, [characters, setCharacters]); // eslint-disable-line react-hooks/exhaustive-deps

  // One-time migration: clear stale subfaction field on wraith characters (was incorrectly set to 'commoner')
  const wraithSubfactionMigrated = useRef(false);
  useEffect(() => {
    if (wraithSubfactionMigrated.current || !characters.length) return;
    const fixed = characters.map(char => {
      if (char.faction !== 'wraith' || !char.subfaction) return char;
      return { ...char, subfaction: '' };
    });
    wraithSubfactionMigrated.current = true;
    if (fixed.some((c, i) => c !== characters[i])) setCharacters(fixed);
  }, [characters, setCharacters]); // eslint-disable-line react-hooks/exhaustive-deps

  // One-time migration: ensure existing characters have all fundamental powers for their faction
  const fundamentalPowersMigrated = useRef(false);
  useEffect(() => {
    if (fundamentalPowersMigrated.current || !characters.length || !gameData.factions.length) return;
    const fixed = characters.map(char => {
      if (!char.faction || isAnanasi2026(char) || isBastet2026(char) || isGrondr2026(char)) return char;
      const faction = gameData.factions.find(f => f.faction_id === char.faction);
      if (!faction?.fundamental_powers) return char;
      const factionPowers = faction.fundamental_powers.split('|');
      const existing = char.fundamentalPowers || [];
      const missing = factionPowers.filter(p => !existing.includes(p));
      if (missing.length === 0) return char;
      return { ...char, fundamentalPowers: [...existing, ...missing] };
    });
    fundamentalPowersMigrated.current = true;
    if (fixed.some((c, i) => c !== characters[i])) setCharacters(fixed);
  }, [characters, setCharacters]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phase 8: Advanced State Management
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFaction, setFilterFaction] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [darkMode, setDarkMode] = useState(true);
  const [accessibility, setAccessibility] = useState({
    highContrast: false,
    largeText: false,
    keyboardNavigation: true
  });
  const [autoSave, setAutoSave] = useState(true);
  const [lastSaved, setLastSaved] = useState(null);
  
  // Faction Change System State
  const [factionChangeModal, setFactionChangeModal] = useState(false);
  const [selectedFactionChange, setSelectedFactionChange] = useState(null);
  const [factionChangeCreationMode, setFactionChangeCreationMode] = useState(false);
  const [originalCharacterForFactionChange, setOriginalCharacterForFactionChange] = useState(null);

  // Version and Changelog Data
  const currentVersion = APP_VERSION;
  const changelog = [
    {
      version: '0.6.0',
      date: '2026-08-04',
      changes: [
        '🔒 ST Power Index: added 85 ST/Charm powers (C/C1/C2/C3 sources) with labeled filter options in the source dropdown',
        '📄 ST Rulebook PDF: added locked ST Rulebook tab to the PDF viewer (password protected)',
        '⚔️ Magic Item Wizard (2025 Rules): full ST item calculator — two benefit slots, relic modifier, specific damage type costs (voted Damage Type Attunements proposal), scorch, flaw list with ST-adjustable reduction, ST free modifier, attunement breakdown and tag preview',
        '⚔️ Magic Item Wizard (2026 Draft): step-based wizard implementing 2026 draft magic item rework — power (faction-matched modifiers), passive trait, 2nd benefit, scorch, full new flaw table with per-flaw attunement reductions, Klaive/Grand Klaive support',
        '🪙 Token Reward Calculator (2025 Rules): ST compensation calculator — XP/Silver/Teaching/Ritual/Magic Item spend tabs, cart with running balance, over-budget warning, 2025 item builder with attunement adjusters',
        '🪙 Token Reward Calculator (2026 Draft): same calculator using 2026 step-based item builder',
        '📦 Shared powers data module: extracted powersData to src/data/powersData.js for reuse across Power Index and all item wizards',
        '💥 Damage Type Attunements: updated all item tools to use new specific damage type cost table (Agg +5, Fire +4, Blood/Dark/Light/Silver/Wolfsbane +3, Gold/Holy/Iron +2, Other +1) replacing old binary Agg/non-Agg system'
      ]
    },
    {
      version: '0.5.3',
      date: '2026-05-12',
      changes: [
        '📖 Entrancement: updated to Blood Burden terminology — target is Blood Bound, effect called Burden, Willpower resistance explicitly permitted'
      ]
    },
    {
      version: '0.5.2',
      date: '2026-05-12',
      changes: [
        '📖 Test Oath renamed to Test Blood Bond; call and description updated to reference Blood Bond (p. 149)'
      ]
    },
    {
      version: '0.5.1',
      date: '2026-05-12',
      changes: [
        '📖 Shatter: sig call volume updated to "as loud as you safely can" (p. 144)',
        '📖 Telepathy: added "does not count as an attack" and Gauntlet use via Breach meta call (p. 147)'
      ]
    },
    {
      version: '0.5.0',
      date: '2026-05-12',
      changes: [
        '📖 Majesty: Blood Oath references updated to Blood Burden — targets are Blood Bound, effect called Burden, Willpower resistance explicitly permitted (p. 137)'
      ]
    },
    {
      version: '0.4.9',
      date: '2026-05-12',
      changes: [
        '📖 Mask of a Thousand Faces: clarified garb requirements — can disguise without face covering or with a second layer of garb; may wear a different set of garb (p. 137)'
      ]
    },
    {
      version: '0.4.8',
      date: '2026-05-12',
      changes: [
        '📖 Leech of Fear: added max Energy cap "to a maximum of 10 more Energy" (p. 134)'
      ]
    },
    {
      version: '0.4.7',
      date: '2026-05-06',
      changes: [
        '📖 Rituals skill updated: level 2 renamed to "Journey Level Scribe", level 3 to "Expert Level Scribe"; Research reward clarified as Complex Public/Guarded; Thesis reward clarified as Expert Public/Guarded/Secret (p. 122)'
      ]
    },
    {
      version: '0.4.3',
      date: '2026-05-06',
      changes: [
        '📄 PDF Fundamental Powers (Issue #9) - Fundamental powers (Regeneration, Sense Spirit, Frail, etc.) now export to the Advantages/Weaknesses rows on the character sheet',
        '📄 PDF Flaws & Derangements (Issue #9) - Self-nerfs (flaws, derangements, mutations, permataint) now export to the Advantages/Weaknesses rows below fundamental powers',
        '📄 PDF Adv/Disadv ordering - Fundamental powers list first, then flaws/derangements/mutations, then any legacy free-text advantages'
      ]
    },
    {
      version: '0.4.2',
      date: '2026-05-05',
      changes: [
        '🔄 Faction Change Dormant Tags - Powers from a character\'s original faction (e.g. vampire-turned-wraith) are now marked DORMANT in the advancement panel with amber styling',
        '📄 PDF Export Dormant Label - Dormant trees print as "Tree Name (Dormant)" on the exported character sheet',
        '🐛 Fix TDZ crash - Removed gameData from useEffect dependency array where it was evaluated before initialization'
      ]
    },
    {
      version: '0.4.1',
      date: '2026-05-05',
      changes: [
        '😴 Dormant Power Tree Tags (Issue #12) - Human characters with multiple subfactions now show amber DORMANT badges on trees belonging to inactive subfactions',
        '🔍 Energy Type Dormancy Logic - Trees are marked dormant when their subfaction energy type (Vitae/Gnosis/Essence/Vitality) differs from the character\'s active energy type',
        '🕷️ Claimed Drone Dormancy - Drone characters see all non-drone trees marked dormant (Drone overrides all other subfactions)',
        '🟨 Amber Dormant Styling - Dormant tree cards display with amber border/background instead of green, replacing the checkmark with a DORMANT pill badge',
        '✅ Fomori/Gorgon Exempt - Claimed Fomori and Gorgon characters never show dormant trees (they remain simultaneously active with original subfaction per rulebook)'
      ]
    },
    {
      version: '0.4.0',
      date: '2026-05-05',
      changes: [
        '🏷️ POWER TREE GROUP SYSTEM: All power trees now assigned to rulebook-accurate named categories',
        '📚 Official Category Names - Clan Disciplines, Common Disciplines, Thaumaturgy, Auspice, Breed, Tribe Gifts, Fera Gifts, Arcanoi Trees, Dark Arcanoi Trees, Sorcerer Trees, Fellowship Trees, Bounty Trees, Talent Trees, Fallen Paths, Wyrm Gifts, Dark Thaumaturgy, Claimed (Drone/Fomori/Gorgon)',
        '📂 Grouped Advancement Panel - Learnable trees now display under labeled section headers, sorted alphabetically within each group',
        '💀 Corrupt Groups Always Last - Fallen Paths, Wyrm Gifts, Dark Arcanoi Trees, Dark Thaumaturgy, and Claimed trees always appear at bottom of the advancement list',
        '🔴 Red Corrupt Tree Cards - Corrupt/dark tree cards render with red border and background in the advancement panel',
        '👹 Claimed Tree Isolation - Each claimed type has its own group; claimed characters cannot learn other claimed trees',
        '🔧 Group-Based Logic - XP cost calculation, PDF export, advancement filters, and creation wizard validation all use group checks instead of hardcoded tree ID lists',
        '✅ Fixed Ravnos Clan Disciplines - Corrected from Animalism/Fortitude/Chimerstry to Celerity/Obfuscate/Presence per rulebook',
        '✅ Fixed Valeren Warrior Level 3 - Corrected powers to Light Weapon and Vengeance of Samiel per rulebook',
        '✅ Fixed Intimation, Pandemonium, Puppetry - Corrected group from Dark Arcanoi to standard Arcanoi Trees',
        '🧛 Fixed Ghoul Power System - Celerity, Fortitude, and Potence are all innate trees; Potence 1 granted free at creation',
        '✅ Fixed Ghoul Character Manager - Ghouls can now learn all vampire power trees at proper XP costs in the character manager'
      ]
    },
    {
      version: '0.3.9',
      date: '2026-05-05',
      changes: [
        '🧟 Fixed Wraith Creation - Next button no longer stays disabled after completing all wraith subfaction fields',
        '📊 Human Base Energy Correction - Base energy corrected to 10 (max cap remains 15)',
        '🧟 Wraith Subfaction System - Three-slot structure (Legion/Guild/Specter) with 28 new purchasable lores across all guilds and legions',
        '🔤 PDF Text Formatting - All power names and fields now display in proper title case with underscores converted to spaces',
        '🧛 Ghoul Innate Tree Deduplication - Celerity, Fortitude, Potence no longer appear twice in the Learn New Powers section'
      ]
    },
    {
      version: '0.3.8',
      date: '2025-08-19',
      changes: [
        '🔧 ENHANCED CLOUD SYNC DIAGNOSTICS & DEBUGGING: Comprehensive diagnostic system for troubleshooting character sync issues',
        '🔍 Comprehensive Diagnostics - Added detailed diagnostic logging for character creation and cloud sync processes',
        '🧪 Test Character Creation - Enhanced test character creation feature with comprehensive error reporting and cloud sync verification',
        '📱 Android Platform Support - Improved Android APK cloud connectivity with enhanced CORS handling and mobile-specific debugging',
        '🔄 Debug Information Panel - Added comprehensive debug information section in Settings showing authentication status and character counts',
        '⚡ Enhanced Error Reporting - Improved error messages and logging throughout the character creation and sync pipeline',
        '✅ CORS Resolution - Fixed CORS issues preventing Android APK from connecting to cloud API',
        '✅ API Endpoint Corrections - Corrected health check endpoint from /auth/status to /health',
        '✅ Authentication State Management - Improved authentication state handling to prevent aggressive auth clearing on non-auth errors',
        '✅ PDF Export for Electron - Fixed PDF template loading issues in Electron desktop application',
        '🔧 Enhanced API Service - Updated API service with better mobile platform detection and error handling',
        '🔧 Railway Backend Integration - Verified and optimized backend connectivity for all platforms'
      ]
    },
    {
      version: '0.3.7',
      date: '2025-08-17',
      changes: [
        '🧙‍♂️ EXPANDED SORCERER POWER TREE ACCESS: Sorcerers can now advance in all power trees',
        '🌟 Sorcerer Tree Expansion - Sorcerers can now advance in all power trees, not just basic ones',
        '💀 Corrupted Tree Access - Added access to corrupted power trees (Death, Demonology, Madness, Ruin) for sorcerers',
        '🤝 Fellowship Tree Access - Sorcerers can now learn from all fellowship trees',
        '� XP Cost Structure - Sorcerers pay learned costs (6/9/12 XP) for corrupted and fellowship trees',
        '🔄 Power Tree Filtering - Modified power tree filtering logic to include corrupted and fellowship trees for sorcerers',
        '� Cost Calculation - Maintained proper XP cost differentiation between innate and learned trees',
        '🎮 User Experience - Enhanced advancement interface with clearer descriptions of available power trees'
      ]
    },
    {
      version: '0.3.6',
      date: '2025-08-17',
      changes: [
        '📱 MOBILE PDF EXPORT OPTIMIZATION: Significantly improved PDF export experience on mobile devices',
        '⏱️ Loading Progress Modal - Added visual loading indicator with progress bar for PDF generation operations',
        '🚀 Enhanced User Feedback - Users now see real-time progress and clear status messages during export',
        '⏰ Timeout Protection - Added 30-second timeout with clear error messages for slow mobile devices',
        '📋 Mobile-Specific UI - Optimized loading modal designed specifically for touch devices',
        '💫 Visual Progress Indicators - Animated progress bars and status updates keep users informed',
        '🛡️ Better Error Handling - More descriptive error messages when PDF generation fails on mobile',
        '⚡ Improved Responsiveness - Export buttons now provide immediate visual feedback on tap',
        '🔄 Smart Progress Simulation - Progressive loading indicators help users understand export is working',
        '📞 Cross-Platform Compatibility - Works seamlessly across web browsers and mobile WebView environments'
      ]
    },
    {
      version: '0.3.6',
      date: '2025-08-17',
      changes: [
        '🔐 VERSION CONTROL SYSTEM: Prevent old app versions from accessing cloud features to ensure compatibility',
        '🚫 Old Version Blocking - Apps older than minimum version cannot connect to cloud API to prevent data corruption',
        '⚡ Immediate Character Refresh - Characters now load instantly after login instead of requiring page refresh',
        '🔄 Enhanced Authentication Flow - Dual callback system ensures characters sync immediately on successful login',
        '📡 API Version Headers - All requests include version information for server-side compatibility checking',
        '⚠️ Version Error Handling - Clear error messages when app version is incompatible with cloud services',
        '🛡️ Graceful Degradation - Incompatible versions fall back to localStorage-only mode automatically',
        '🔧 Centralized Version Management - Single version.js file controls app version and compatibility rules',
        '✅ Enhanced Login Process - Login now triggers immediate character data refresh and cloud sync verification',
        '🚨 User-Friendly Alerts - Version incompatibility shows clear upgrade prompts with download instructions'
      ]
    },
    {
      version: '0.3.5',
      date: '2025-08-17',
      changes: [
        '🌐 OFFLINE MODE STABILITY FIX: Resolved critical UI breaking issues when transitioning between online and offline states',
        '🛡️ Network Transition Handling - Authentication checks now properly handle offline scenarios without clearing valid tokens',
        '🔄 Improved Error Recovery - Better fallback mechanisms to localStorage when API calls fail due to network issues',
        '📱 Online Status Monitoring - Added real-time network status detection and appropriate behavior changes',
        '💾 Enhanced Data Persistence - Character updates now properly save to localStorage as backup when cloud sync fails',
        '⚡ Graceful Degradation - App maintains full functionality when going offline, with automatic sync when back online',
        '🚨 Authentication Resilience - Only clear auth tokens on definitive auth failures (401/403), not network errors',
        '🔧 Loading State Fixes - Improved loading state management to prevent UI breaks during network transitions',
        '📊 Comprehensive Fallbacks - Multiple layers of error handling ensure app always loads character data from somewhere',
        '🔍 Better Error Logging - Enhanced debugging information for network status and auth state changes'
      ]
    },
    {
      version: '0.3.4',
      date: '2025-08-17',
      changes: [
        '🧙‍♂️ EXPANDED SORCERER POWER TREE ACCESS: Sorcerers can now advance in all power trees, not just basic ones',
        '💀 Corrupted Tree Access - Added access to corrupted power trees (Death, Demonology, Madness, Ruin) for sorcerers',
        '🤝 Fellowship Tree Access - Sorcerers can now learn from all fellowship trees (ahl_i_batin, craftmason, messianic_voices, old_faith, order_of_hermes, spirit_talkers, valdaermen, veneficti)',
        '💰 XP Cost Structure - Sorcerers pay learned costs (6/9/12 XP) for corrupted and fellowship trees while maintaining innate costs (3/6/9 XP) for basic trees',
        '� CLAIMED STATUS POWER RETENTION: Claimed characters (Gorgon, Drone, Fomori) now retain access to their original subfaction powers',
        '🌟 Dual Heritage System - Claimed Sorcerers can still learn all sorcerer powers (basic, corrupted, fellowship) at original costs after transformation',
        '🧠 Claimed Subfaction Compatibility - All human subfactions (Sorcerer, Ghoul, Kinfolk, Commoner) retain power access when claimed',
        '⚖️ Cost Preservation - Original subfaction powers maintain their original XP costs after claiming transformation',
        '📝 UI Updates - Updated character advancement interface descriptions to show both claimed and original power access',
        '🔄 Power Tree Filtering - Enhanced filtering logic to include both claimed powers and original subfaction powers',
        '📊 Cost Calculation - Maintained proper XP cost differentiation for dual heritage characters',
        '🎮 User Experience - Enhanced advancement interface with clearer descriptions of available power trees for claimed characters'
      ]
    },
    {
      version: '0.3.3',
      date: '2025-08-04',
      changes: [
        '🎨 MAJOR UI ENHANCEMENTS: Comprehensive improvements to character builder interface and functionality',
        '🌟 Dark Arcanoi Power System - Complete implementation with special UI indicators, cost calculations, and XP integration',
        '⚠️ Natus Mandatory Flaw System - Fixed character creation validation to require flaw selection for Natus subfaction',
        '📱 Mobile Export Optimization - Enhanced export buttons with touch-friendly design and improved user experience',
        '🛡️ Error Boundary Improvements - Fixed null reference crashes with componentStack error display',
        '🔧 Character ID Type Safety - Resolved startsWith() errors while preserving numeric ID storage system',
        '💾 String Conversion Wrapper - Implemented String() wrapper approach for API compatibility without breaking storage',
        '✅ Export Button Enhancement - Added mobile-optimized touch handling with proper event propagation',
        '🚀 Settings Panel Upgrade - Improved Settings component with enhanced export functionality and cloud sync status',
        '🔍 API Character Detection - Fixed character type detection with proper String conversion for both local and cloud IDs',
        '⚡ Hook Integration Fixes - Enhanced useCharacters hook with robust ID type handling across all operations',
        '🛠️ Code Quality Improvements - Resolved all ESLint parsing errors and compilation issues',
        '🎯 User Experience Polish - Streamlined character creation flow with better validation feedback',
        '📊 Export System Reliability - Improved JSON, CSV, and individual character export with proper error handling',
        '🔄 Cloud Sync Compatibility - Maintained backward compatibility while enhancing type safety for all ID operations'
      ]
    },
    {
      version: '0.3.2',
      date: '2025-07-30',
      changes: [
        '🎯 COMPLETE POWER & ADVANCEMENT SYSTEM OVERHAUL: Systematic conversion of all character advancement buttons to cloud sync',
        '✅ Power Learning Persistence - All power advancement buttons now properly save to database instead of only updating local state',
        '✅ Merit Management - Merit addition and removal buttons now sync to cloud with proper XP calculation',
        '✅ Stat Advancement - Energy, Willpower, and other stat modification buttons now persist to database',
        '✅ XP System Integration - Check-in XP, manual XP adjustments, and all XP-related changes now save to cloud',
        '✅ Lore System - Lore purchase and removal buttons now properly sync with database',
        '✅ Character Limitations - Self-nerf form and limitation removal now persist to cloud',
        '✅ Faction Change Powers - Free faction change power selections now save correctly',
        '🔒 Search Filter Security - Fixed critical bug where search filters were overwriting user authentication',
        '🔍 ObjectId Query Optimization - Implemented comprehensive $and query structure for MongoDB compatibility',
        '⚡ Authentication Preservation - Search and faction filters now preserve user authentication instead of destroying it',
        '🚫 500 Error Resolution - Fixed undefined reference errors in backend logging that were causing server crashes',
        '🌐 API URL Correction - Fixed API base URL from shadowaccordapi to shadowaccordcharacterbuilder for proper connectivity',
        '🔧 Character Deletion - Fixed character deletion functionality to properly call cloud API instead of local-only removal',
        '📡 Railway Deployment - Established Railway CLI access for real-time debugging and deployment monitoring',
        '🔄 Error Handling - Improved cloud sync error handling with proper fallback mechanisms',
        '⚡ Systematic Pattern Conversion - Converted 15+ advancement buttons from local-only to cloud sync pattern',
        '🛡️ Security Hardening - All user queries now use secure $and structure to prevent authentication bypass',
        '📊 Database Operations - All character modifications now properly call charactersAPI.update() for cloud persistence',
        '🔒 Email Privacy Protection - User emails are now hidden from all API responses except user\'s own profile',
        '🛡️ Admin Route Security - Admin endpoints now require proper authentication and role verification',
        '🔐 Stronger Password Requirements - Minimum 8 characters with letter + number/special character requirement',
        '📱 Optional Login - Login is completely optional, only required if you want cloud save functionality across devices',
        '💾 Hybrid Storage - App works fully offline with localStorage, cloud sync available when logged in'
      ]
    },
    {
      version: '0.3.1',
      date: '2025-07-29',
      changes: [
        '🔧 MAJOR CLOUD SYNC FIXES: Resolved all critical cloud synchronization issues for character storage',
        '🚨 Fixed Character Creation Integration - App was only saving to local state, never calling cloud functions',
        '🛠️ Fixed API Data Format - Corrected character creation API to send data in expected backend format',
        '📊 Fixed Character Data Retrieval - Backend now returns complete character objects instead of limited fields',
        '⚠️ Removed Required Field Validation - Backend validation was blocking character creation with empty initial values',
        '🔄 Added Cloud Save Calls - Character creation now properly calls cloudCreateCharacter() after local save',
        '🔄 Added Cloud Update Calls - Faction changes now properly call cloudUpdateCharacter() for existing characters',
        '🔍 Enhanced Debugging - Added comprehensive logging to API requests, responses, and character operations',
        '💾 Improved Data Structure - Character loading now properly retrieves stats, skills, powers, merits, and all character data',
        '🚀 Backend API Improvements - Fixed character list endpoint to return full character data for proper frontend display',
        '🔐 Authentication Token Logging - Added request/response tracking to identify authentication issues',
        '⚡ Character Creation Debugging - Added detailed logging for cloud save attempts and fallback behavior',
        '🌐 API Error Handling - Enhanced error reporting with detailed response data for troubleshooting',
        '✅ Complete Character Sync - Characters now properly sync to cloud storage and are accessible across devices',
        '🔒 Backend Model Updates - Made name, player, faction, subfaction optional with default empty values',
        '📝 Comprehensive Error Logging - Added backend logging for character creation requests and validation errors'
      ]
    },
    {
      version: '0.3.0',
      date: '2025-07-29',
      changes: [
        '🌐 MAJOR RELEASE: Full-Stack Web Application - Live at shadowaccordcharacterbuilder.up.railway.app',
        '☁️ Cloud Character Storage - MongoDB Atlas database with JWT authentication for cross-device character sync',
        '🔐 Complete Authentication System - Secure user registration, login, logout, and password reset functionality',
        '🔄 Hybrid Storage Architecture - Smart localStorage + cloud storage system for offline access and online sync',
        '🚀 Professional Deployment - Node.js/Express API backend deployed on Railway platform with custom domains',
        '🎨 Redesigned Authentication UI - Minimizable, right-positioned login interface that stays out of the way',
        '📱 Smart Environment Detection - Automatic API endpoint selection for production, development, and mobile platforms',
        '🏠 Home Screen Only Authentication - Login interface only appears on main menu for cleaner user experience',
        '⚙️ Enhanced Settings Panel - System status dashboard moved to Settings with comprehensive storage information',
        '�️ Security Infrastructure - bcryptjs password hashing, JWT tokens, CORS configuration, and protected endpoints',
        '💾 Seamless Character Migration - Automatic migration of existing localStorage characters to cloud storage',
        '� Backend Architecture - RESTful API with character CRUD operations, user management, and data validation',
        '📊 Improved Data Management - Enhanced backup system with both local export and cloud synchronization options',
        '🌍 Cross-Platform Compatibility - Backend works seamlessly with web, Electron desktop, and mobile versions',
        '⚡ Performance Optimization - Efficient API calls and data synchronization to minimize bandwidth usage',
        '🔒 Data Safety Features - Both local backup preservation and secure cloud storage with conflict resolution'
      ]
    },
    {
      version: '0.2.3',
      date: '2025-07-30',
      changes: [
        'Fixed lore assignment system for Gifted Kinfolk characters during character creation',
        'Enhanced lore assignment logic to properly handle both Fera and Garou tribal lore patterns',
        'Gifted Kinfolk now correctly receive Shifter Lore plus appropriate tribal/fera lore based on selected tribal tree',
        'Fixed issue where Fera subfactions (Ananasi, Bubasti, Corax, etc.) were not getting their specific lore during automatic assignment',
        'Improved lore assignment debugging with comprehensive console logging for troubleshooting'
      ]
    },
    {
      version: '0.2.2',
      date: '2025-07-28',
      changes: [
        'Added Wraith Passion system for character creation',
        'Implemented passion selection interface requiring 2 passions from 6 available options (Anger, Fear, Hate, Love, Pain, Pleasure)',
        'Integrated passion data with PDF export - wraith characters now export passion information to character sheets',
        'Added passion validation during character creation to ensure proper selection',
        'Enhanced character review display to show selected passions for wraith characters',
        'Updated Valeren Warrior discipline with expanded Level 1 powers',
        'Added "Sense Mental" and "Sense Health" to existing "Sense Max Health" for Valeren Warrior Level 1',
        'Implemented Android-compatible scroll-to-top functionality for character creation navigation',
        'Enhanced navigation buttons (Previous, Next, Continue, Create Character) with multi-method scroll reset',
        'Added comprehensive Android WebView compatibility with fallback scroll methods',
        'Fixed mobile navigation scroll issues during character creation process'
      ]
    },
    {
      version: '0.2.1',
      date: '2025-07-27',
      changes: [
        'Updated package dependencies to latest versions for improved security and performance',
        'Enhanced mobile responsiveness and touch interaction support',
        'Fixed minor UI alignment issues on smaller screen sizes',
        'Optimized character data validation and error handling',
        'Improved PDF export reliability across different platforms'
      ]
    },
    {
      version: '0.2.0',
      date: '2025-07-26',
      changes: [
        'Added comprehensive Power Index with searchable database of all 166+ player powers from the rulebook',
        'Implemented Power Index as standalone page accessible from main menu',
        'Integrated Power Index as tab in character manager for quick reference during character building',
        'Added advanced search functionality: search by power name, description, sources, calls, or any text',
        'Implemented filtering system: filter by power source (H1, S3, V3, etc.) and type (DAMAGE, MENTAL, TOUCH, etc.)',
        'Added sorting options: sort powers by name, type, or cost with real-time results counter',
        'Created responsive design with dark theme matching existing application style',
        'Updated PDF export energy costs with comprehensive and accurate power cost categorization',
        'Expanded PDF export power costs from 13 to 45+ "None" cost powers including all sensory abilities',
        'Added missing energy cost categories: 3 Energy, 4 Energy powers with proper classification',
        'Enhanced PDF export accuracy: all 166+ powers now have correct cost categorization matching rulebook',
        'Fixed ESLint warnings: removed unused showLoreSearch, setShowLoreSearch, and PowerIndexComponent variables',
        'Improved code quality by removing unused imports and state variables'
      ]
    },
    {
      version: '0.1.9',
      date: '2025-07-24',
      changes: [
        'Fixed PDF export functionality in Android APK builds',
        'Added Capacitor Filesystem plugin for cross-platform file operations',
        'Updated loadPdfFile() function to support Capacitor/Android environments with web fetch fallback',
        'Created downloadFile() helper function that works across web, Electron, and Android platforms',
        'Android PDF exports now save to Documents folder with user notification',
        'Replaced web-only blob download methods with cross-platform file saving',
        'Enhanced PDF export error handling for mobile environments'
      ]
    },
    {
      version: '0.1.8',
      date: '2025-07-24',
      changes: [
        'Fixed PDF export functionality in built Electron executable (.exe) files',
        'Added IPC (Inter-Process Communication) handlers to Electron main process for secure PDF file loading',
        'Created preload.js script to safely expose PDF loading functionality to renderer process',
        'Implemented loadPdfFile() helper function that works in both web browsers and Electron apps',
        'Updated package.json build configuration to include preload.js and all PDF template files',
        'Enhanced error handling for PDF export with detailed error messages and environment detection',
        'Added comprehensive logging for PDF export debugging and troubleshooting',
        'Fixed ESLint warnings: wrapped formatDisplayText in useCallback hook',
        'Added missing formatDisplayText dependency to generateCharacterSheet useCallback',
        'Updated git configuration to use "horsehhhh" as author instead of "Shadow Accord Team"',
        'Updated package.json author field to "horsehhhh and Claude"',
        'Updated README.md with proper project information and author credits',
        'Build now compiles successfully with zero ESLint warnings'
      ]
    },
    {
      version: '0.1.7',
      date: '2025-07-24',
      changes: [
        'Updated PDF export to use new character sheet template: "Shadow accord fixed fillable character sheet 7.24.pdf"',
        'Reorganized PDF field mappings: innate powers (fields 1-3), learned powers first half (fields 4-25), learned powers second half (rows 0-21 → fields 27-48), skills (fields 49-63)',
        'Fixed PDF export power display - now shows actual power names instead of "true"',
        'Implemented proper power name extraction from CSV game data using pipe-delimited parsing',
        'Fixed lore field export issues by mapping correct field names with leading spaces for rows 1-7',
        'Resolved "[object Object]" display in lore fields by implementing proper object property extraction',
        'Added comprehensive power cost system with 177 total powers categorized by energy/willpower/virtue costs',
        'Implemented power cost display in PDF export with proper cost extraction logic',
        'Removed merit level numbers from PDF export (e.g., "Moon Ties 2" now shows as "Moon Ties")',
        'Added regex replacement to remove "Gift" suffix from power tree names in PDF output',
        'Added rank/generation tab to character manager interface',
        'Implemented shifter rank system with 6 ranks: cub, cliath, fostern, adren, athro, elder',
        'Made shifters select rank during character creation as mandatory step',
        'Updated vampire generation system to range from 6th-13th generation (6th oldest, 13th youngest)',
        'Added subfaction field mapping for shifters: tribe (field 1), breed (field 2), auspice (field 3)',
        'Implemented generation/rank field restriction - empty for non-shifters and non-vampires',
        'Enhanced character data structure to store rank/generation information',
        'Added rank/generation validation and UI integration throughout character creation flow'
      ]
    },
    {
      version: '0.1.6',
      date: '2025-07-23',
      changes: [
        'Enhanced Natus Mandatory Flaw System: Redesigned to match derangement system patterns used by other subfactions',
        'Added 7 new vampire power trees: Deimos, Thaumaturgy: Rego Aquam, and 5 Dark Thaumaturgy paths',
        'Implemented automatic Permatainted effects for power advancement from corrupt trees (Death, Demonology, Wyrm gifts, Dark Thaumaturgy, Daimoinon, Dark Arcanoi)',
        'Added automatic derangement requirement for Wyrm Madness gift advancement',
        'Implemented fundamental Permatainted status for Drone, Gorgon, and Fomori claimed characters',
        'Updated Tremere clan to have Thaumaturgy: Rego Vitae as innate instead of generic Thaumaturgy',
        'Fixed Natus flaw requirement validation and UI display issues'
      ]
    },
    {
      version: '0.1.5',
      date: '2025-07-22',
      changes: [
        'Fixed critical "Assignment to constant variable" error in character creation',
        'Resolved mutation issues in handleFactionChangeTransformation function',
        'Fixed const variable mutations in advanceCharacter and reduceCharacter functions',
        'Corrected immutable state management in character creation power selection',
        'Fixed faction change completion handler to use proper immutable updates',
        'Resolved "some is not a function" error in lore system',
        'Fixed lore data structure inconsistency - converted from object to array format',
        'Added defensive programming for backward compatibility with existing character lores',
        'Ensured all character state updates follow React immutability requirements',
        'Fixed character creation for all factions, especially shifter characters',
        'Improved error handling and data migration for lore system',
        'Enhanced character display to handle both old and new lore data formats'
      ]
    },
    {
      version: '0.1.4',
      date: '2025-07-22',
      changes: [
        'Added Sense Spirit as a fundamental power to Gorgon faction',
        'Added Sense Spirit as a fundamental power to Claimed Drone characters',
        'Added Sense Spirit as a fundamental power to Claimed Fomori characters',
        'Enhanced Claimed Gorgon to receive both Frail and Sense Spirit fundamental powers',
        'Added free lore system for Ghouls during character creation',
        'Ghouls automatically receive Vampire Lore for free at character creation',
        'Added optional clan selection for Ghouls with clan-specific lore rewards',
        'Ghouls who select a clan receive that clan\'s lore for free (if restrictions are met)',
        'Added clan restriction warnings for special bloodlines (Giovanni, Lamia)',
        'Enhanced character creation UI with clan selection step for Ghoul characters',
        'Added free lore system for Sorcerers with fellowship selection',
        'Sorcerers who choose a fellowship receive both Mage Lore and fellowship-specific lore for free',
        'Enhanced fellowship selection UI to explain lore benefits for magical training'
      ]
    },
    {
      version: '0.1.3',
      date: '2025-07-22',
      changes: [
        'Added comprehensive Faction Change System for supernatural transformation',
        'Humans can become Vampire, Shifter, Gorgon, Drone, or Fomori',
        'Any faction (except Wraith) can become Wraith',
        'Faction changes preserve current energy amount up to new faction maximum',
        'Vampires gain 3 free powers from innate disciplines after transformation',
        'Shifters gain 3 free power dots and forced Homid innate after awakening',
        'Wraiths gain 3 free powers from Arcanoi after death',
        'Gorgons gain first dot of Gorgon tree for free after transformation',
        'Drones gain access to Weaver trees (Stasis, Weaver, Onesong) after claiming',
        'Fomori can select manifestation tree after possession',
        'All faction changes recorded in advancement history for tracking',
        'Added faction change modal with detailed transformation information',
        'Added free power assignment UI for post-transformation benefits',
        'Faction changes represent major story moments (Embrace, First Change, Death, etc.)',
        'System maintains character investment while enabling supernatural progression',
        'Fixed faction change free dots calculation - now properly shows 0/3 for new faction selection',
        'Faction changes preserve all existing powers while resetting creation dot counter',
        'Removed misleading XP messages during faction changes (no free XP given for transformations)',
        'Added separate tracking for creation dots vs purchased powers during faction changes',
        'Faction change modal now appears properly at root level with enhanced visibility',
        'Enhanced faction change system to redirect through character creation for proper setup',
        'Added faction change creation mode with preserved character data (name, player, XP)',
        'Faction change character creation skips skills section (skills transfer from original character)',
        'Fixed double application of free dots during faction transformation',
        'Corrected faction change completion to update existing character instead of creating duplicate',
        'Added proper free dot tracking with creationDotsUsed counter for faction changes',
        'Fixed tempFactionChangePowers calculation to prevent unlimited free dot usage',
        'Enhanced level ratio constraints for shifter faction changes (only applies to new shifter powers)',
        'Added claimed status option for Faithful characters during character creation',
        'Faithful can now be claimed by Gorgon or possessed by Fomori Bane during creation',
        'Dual heritage Faithful gain access to both bounty tree and claimed powers at innate costs',
        'Improved faction transformation modal with proper z-index and backdrop positioning'
      ]
    },
    {
      version: '0.1.2',
      date: '2025-07-22',
      changes: [
        'Added Claimed Status System for dual heritage characters',
        'Gorgon and Fomori can now claim human subfactions (Sorcerer, Ghoul, Gifted Kinfolk, Commoner)',
        'Characters retain access to both original and claimed supernatural powers',
        'All powers from both heritages cost innate XP rates (3/6/9) instead of learned rates',
        'Enhanced character creation flow: select primary subfaction first, then optional claimed status',
        'Added Fomori power tree selection for claimed Fomori characters',
        'Gorgon claimed characters automatically receive "Frail" fundamental power',
        'Added separate power display sections for original and claimed status powers',
        'Updated character validation to support dual heritage combinations',
        'Enhanced character review to show both original subfaction and claimed status',
        'Extended character data structure with claimedStatus, selectedFomoriTree, and claimedInnateTreeIds fields',
        'Added Sense Spirit as a fundamental power to Gorgon faction',
        'Added Sense Spirit as a fundamental power to Claimed Drone characters', 
        'Added Sense Spirit as a fundamental power to Claimed Fomori characters',
        'Enhanced Claimed Gorgon to receive both Frail and Sense Spirit fundamental powers',
        'Added free lore system for Ghouls during character creation',
        'Ghouls automatically receive Vampire Lore for free at character creation',
        'Added optional clan selection for Ghouls with clan-specific lore rewards',
        'Ghouls who select a clan receive that clan\'s lore for free (if restrictions are met)',
        'Added clan restriction warnings for special bloodlines (Giovanni, Lamia)',
        'Enhanced character creation UI with clan selection step for Ghoul characters',
        'Added free lore system for Sorcerers with fellowship selection',
        'Sorcerers who choose a fellowship receive both Mage Lore and fellowship-specific lore for free',
        'Enhanced fellowship selection UI to explain lore benefits for magical training',
        'Added "Back to Menu" button on first page of character creation for easy exit',
        'Improved character creation navigation - "Previous" works for subsequent pages',
        'Enhanced free lore preview system to show automatic lore assignments during character creation'
      ]
    },
    {
      version: '0.1.1',
      date: '2025-07-21',
      changes: [
        'Fixed Medium merit availability for non-wraith factions',
        'Improved merit filtering logic for "non-" prefix restrictions',
        'Added Warder of Man shifter tribe and power tree',
        'Warder of Man powers: Pence from Heaven, Fabricate Armor, Cloak Sight',
        'Gifted Kinfolk can now access Warder of Man powers',
        'Removed Bastet Gift power tree (no longer necessary)',
        'Improved lore UI scaling - increased display height by 50%',
        'Added "None" option to wraith legion selection',
        'Added "Enfant" guild option for wraiths',
        'Fixed sorcerer character creation - now gets 1 free dot instead of 3',
        'Fixed XP calculation inconsistencies throughout the application',
        'Removed redundant "Total XP" counter from character sheet header',
        'Fixed XP display labels - clarified "Available XP" vs "Total Earned"',
        'Fixed incorrect XP calculations in lore purchasing and other areas',
        'Corrected character card, sorting, CSV export, and dashboard XP labels',
        'Improved mobile scaling - better padding and responsive layouts',
        'Enhanced mobile character management screen with responsive grids',
        'Added responsive text sizes and improved mobile navigation',
        'Fixed mobile APK scaling issues with proper container sizing'
      ]
    },
    {
      version: '0.1.0',
      date: '2025-07-21',
      changes: [
        'Initial release of Shadow Accord Character Builder',
        'Character creation system for all factions',
        'Merit system with faction restrictions',
        'Power learning and advancement system',
        'XP tracking and management',
        'Character import/export functionality',
        'Dark mode and accessibility options',
        'Auto-save functionality'
      ]
    }
  ];


  // ========================================
  // CSV DATA FROM SHADOW ACCORD RULEBOOK
  // ========================================
  const gameDataCSV = {
    // NOTE: For human subfactions, if a character qualifies for multiple subfactions with different energy types, 
    // the non-Vitality energy type takes precedence. For example, Sorcerer + Claimed Gorgon/Fomori/Drone = Essence energy type.
    factions: `faction_id,faction_name,energy_type,base_health,base_willpower,base_energy,base_virtue,virtue_type,fundamental_powers
human,Human,Vitality,10,1,10,7,Humanity,
vampire,Vampire,Vitae,10,1,15,6,Road,Amaranth|Bestial Frenzy|Blood Buff|Draining|Paralyzing Bite|Regeneration 1|Test Faction|Test Vitae
shifter,Shifter,Gnosis,10,1,10,7,Rage,Bestial Frenzy|Bestial Healing|Regeneration 2|Step Sideways|War Form
wraith,Wraith,Pathos,10,1,10,4,Angst,Fetter Healing|Portal Walk|Regeneration 1|Sense Emotion|Sense Living|Sense Maximum Health|Temporary Angst|Umbra Sight`,

    subfactions: `subfaction_id,subfaction_name,faction_id,type,energy_type,restrictions,dormancy_rules,innate_trees
ananasi,Ananasi,shifter,fera,Gnosis,,,ananasi_gift
assamite,Assamite,vampire,clan,Vitae,,,celerity|obfuscate|quietus
baali,Baali,vampire,clan,Vitae,,,daimoinon|obfuscate|presence
bagheera,Bagheera,shifter,fera,Gnosis,,,bagheera_gift
black_fury,Black Fury,shifter,tribe,Gnosis,,,black_fury_gift
black_spiral_dancer,Black Spiral Dancer,shifter,tribe,Gnosis,Wyrm aligned,,corruption|cunning|defiling|fear|madness_wyrm|strength
bone_gnawer,Bone Gnawer,shifter,tribe,Gnosis,,,bone_gnawer_gift
brujah,Brujah,vampire,clan,Vitae,,,celerity|potence|presence
bubasti,Bubasti,shifter,fera,Gnosis,,,bubasti_gift
caitiff,Caitiff,vampire,clan,Vitae,,,choice|choice|choice
cappadocian,Cappadocian,vampire,clan,Vitae,,,auspex|fortitude|necromancy
ceilican,Ceilican,shifter,fera,Gnosis,,,ceilican_gift
child_of_gaia,Child of Gaia,shifter,tribe,Gnosis,,,child_of_gaia_gift
claimed_drone,Claimed (Drone),human,special,Vitality,All other subfactions go dormant,,custom_selection
claimed_fomori,Claimed (Fomori),human,special,Vitality,Can be active with another subfaction,,custom_selection
claimed_gorgon,Claimed (Gorgon),human,special,Vitality,Can be active with another subfaction,,custom_selection
commoner,Commoner,human,base,Vitality,,,custom_selection
corax,Corax,shifter,fera,Gnosis,,,corax_gift
faithful,Faithful,human,special,Vitality,10 Humanity required,Less than 10 Humanity,custom_selection
fallen_fera,Fallen Fera,shifter,fera,Gnosis,Wyrm aligned,,corruption|cunning|defiling|fear|madness_wyrm|strength
fenrir,Fenrir,shifter,tribe,Gnosis,,,fenrir_gift
fianna,Fianna,shifter,tribe,Gnosis,,,fianna_gift
gangrel,Gangrel,vampire,clan,Vitae,,,animalism|fortitude|protean
gargoyle,Gargoyle,vampire,clan,Vitae,,,fortitude|potence|visceratika
ghoul,Ghoul,human,special,Vitae,,Drone active,celerity|fortitude|potence
giovanni,Giovanni,vampire,clan,Vitae,Cappadocian bloodline,,fortitude|necromancy|potence
kinfolk,Gifted Kinfolk,human,special,Gnosis,Kinfolk merit,Ghoul or Drone active,homid
lamia,Lamia,vampire,clan,Vitae,Cappadocian bloodline - Female only,,fortitude|necromancy|potence
lasombra,Lasombra,vampire,clan,Vitae,,,dominate|obtenebration|potence
malkavian,Malkavian,vampire,clan,Vitae,,,auspex|dementation|obfuscate
nosferatu,Nosferatu,vampire,clan,Vitae,,,animalism|obfuscate|potence
ratkin,Ratkin,shifter,fera,Gnosis,,,ratkin_gift
ravnos,Ravnos,vampire,clan,Vitae,,,celerity|obfuscate|presence
red_talon,Red Talon,shifter,tribe,Gnosis,Cannot be Homid,,red_talon_gift
salubri_healer,Salubri (Healer),vampire,clan,Vitae,,,auspex|fortitude|valeren_healer
salubri_warrior,Salubri (Warrior),vampire,clan,Vitae,,,auspex|fortitude|valeren_warrior
shadow_lord,Shadow Lord,shifter,tribe,Gnosis,,,shadow_lord_gift
silent_strider,Silent Strider,shifter,tribe,Gnosis,,,silent_strider_gift
silver_fang,Silver Fang,shifter,tribe,Gnosis,,,silver_fang_gift
sorcerer,Sorcerer,human,special,Essence,,Ghoul or Drone active,custom_selection
swara,Swara,shifter,fera,Gnosis,,,swara_gift
toreador,Toreador,vampire,clan,Vitae,,,auspex|celerity|presence
tremere,Tremere,vampire,clan,Vitae,,,auspex|dominate|thaumaturgy_rego_vitae
tzimisce,Tzimisce,vampire,clan,Vitae,,,animalism|auspex|vicissitude
ventrue,Ventrue,vampire,clan,Vitae,,,dominate|fortitude|presence
warder_of_man,Warder of Man,shifter,tribe,Gnosis,,,warder_of_man_gift
iron_legion,Iron Legion,wraith,legion,Pathos,,,custom_selection
skeletal_legion,Skeletal Legion,wraith,legion,Pathos,,,custom_selection
grim_legion,Grim Legion,wraith,legion,Pathos,,,custom_selection
penitent_legion,Penitent Legion,wraith,legion,Pathos,,,custom_selection
emerald_legion,Emerald Legion,wraith,legion,Pathos,,,custom_selection
silent_legion,Silent Legion,wraith,legion,Pathos,,,custom_selection
legion_of_paupers,Legion of Paupers,wraith,legion,Pathos,,,custom_selection
legion_of_fate,Legion of Fate,wraith,legion,Pathos,,,custom_selection
no_legion,None,wraith,legion,Pathos,,,custom_selection
renegades,Renegades,wraith,legion,Pathos,,,custom_selection
heretics,Heretics,wraith,legion,Pathos,,,custom_selection
ahrimanes,Ahrimanes,vampire,clan,Vitae,,,animalism|potence|spiritus
kiasyd,Kiasyd,vampire,clan,Vitae,,,dominate|mytherceria|obtenebration
laibon,Laibon,vampire,clan,Vitae,,,abombwe|animalism|fortitude
lhiannan,Lhiannan,vampire,clan,Vitae,,,animalism|ogham|presence
senate,The Senate,vampire,clan,Vitae,,,obfuscate|presence|serpentis
khan,Khan,shifter,fera,Gnosis,,,khan_gift
simba,Simba,shifter,fera,Gnosis,,,simba_gift
gurahl,Gurahl,shifter,fera,Gnosis,,,gurahl_gift
mokole,Mokolé,shifter,fera,Gnosis,,,mokole_gift
nagah,Nagah,shifter,fera,Gnosis,,,nagah_gift
rokea,Rokea,shifter,fera,Gnosis,,,rokea_gift
no_guild,None,wraith,guild,Pathos,,,custom_selection
artificers,Artificers,wraith,guild,Pathos,,,custom_selection
masquers,Masquers,wraith,guild,Pathos,,,custom_selection
pardoners,Pardoners,wraith,guild,Pathos,,,custom_selection
usurers,Usurers,wraith,guild,Pathos,,,custom_selection
chanteurs,Chanteurs,wraith,guild,Pathos,,,custom_selection
harbingers,Harbingers,wraith,guild,Pathos,,,custom_selection
oracles,Oracles,wraith,guild,Pathos,,,custom_selection
sandmen,Sandmen,wraith,guild,Pathos,,,custom_selection
haunters,Haunters,wraith,guild,Pathos,,,custom_selection
monitors,Monitors,wraith,guild,Pathos,,,custom_selection
spooks,Spooks,wraith,guild,Pathos,,,custom_selection
proctors,Proctors,wraith,guild,Pathos,,,custom_selection
puppeteers,Puppeteers,wraith,guild,Pathos,,,custom_selection
alchemists,Alchemists,wraith,guild,Pathos,,,custom_selection
mnemoi,Mnemoi,wraith,guild,Pathos,,,custom_selection
solicitors,Solicitors,wraith,guild,Pathos,,,custom_selection
enfant,Enfant,wraith,guild,Pathos,,,custom_selection`,

    skills: `skill_id,skill_name,category,description,faction_restrictions
academics,Academics,OTHER,Literacy - read/write languages; Tutor - teach extra skill; Mentor - teach extra power,
alchemy,Alchemy,PRODUCTION,Bottle Essence; Energy Conversion; Alchemical Wisdom,sorcerer
archery,Archery,COMBAT,Bow/crossbow proficiency; Pinning Shot - Root power; Overdraw - Brutal Strike power,
armory,Armory,PRODUCTION,Weapon/armor crafting; Repair armor; Rapid Repair,
brawl,Brawl,COMBAT,Dual brawl boffers; Deflect with brawl boffers; Knockout - Daze power,
guidance,Guidance,OTHER,Fascination - Guidance+Passion; Inspiration - Guidance+Meditate; Foreboding - Guidance+Despair,
herbalism,Herbalism,PRODUCTION,Herbalism Points for potions/poisons; Medicinal Application; Mithridatism - Resist Poison,
holy_water,Holy Water,PRODUCTION,Holy Water production; Purify - Cleanse power; Sanctify - Sanctuary power,human
locksmith,Locksmith,PRODUCTION,Keysmith; Lock production; Lockpick,
medicine,Medicine,OTHER,Health Check - Medicine 2/Sense Health; First Aid - Medicine 4/Detect Dead/Dying/Incapacitated; Diagnosis - Medicine 6/Detect Condition,
melee,Melee,COMBAT,Martial weapon proficiency; Great Weapons - 2 damage; Flourish - Disarm power,
rituals,Rituals,OTHER,1: Scribe - receive 1 Simple Public ritual; 2: Journey Level Scribe - receive 1 Simple Public or Guarded ritual OR Research (turn in 3 Simple+ scrolls for 1 Complex Public/Guarded ritual); 3: Expert Level Scribe - receive 1 Simple/Guarded/Secret ritual OR Thesis (turn in 3 Complex+ scrolls for 1 Expert Public/Guarded/Secret ritual),
shields,Shields,COMBAT,Shield proficiency; Glancing Blow - Withstand power; Deflection - Avoidance power,`,

    powerTrees: `tree_id,tree_name,faction,group,level1_powers,level2_powers,level3_powers
ahroun,Ahroun,shifter,auspice,Silver Claws,Might,Brutal Strike
ananasi_gift,Ananasi Gift,shifter,fera_gift,Cloak,Venom,Meld
animalism,Animalism,vampire,common,Beast Mind,Disquiet|Induce Frenzy,Frenzy Control
animal,Animal,human,sorcerer,Beast Mind,Disquiet|Induce Frenzy,Frenzy Control
argos,Argos,wraith,arcanos,Cloak,Resilience,Hasty Escape
auspex,Auspex,vampire,common,Sense Amaranth|Sense Emotion|Sense Item|Sense Vitae,Telepathy,Cloak Sight
bagheera_gift,Bagheera Gift,shifter,fera_gift,Detect Taint,Fire Weapon,Daze
bubasti_gift,Bubasti Gift,shifter,fera_gift,Forgetful Mind,Entrancement,Form of Vapor
ceilican_gift,Ceilican Gift,shifter,fera_gift,Hallucination|Withstand,Fire Weapon,Hasty Escape
swara_gift,Swara Gift,shifter,fera_gift,Razor Claws,Mask of a Thousand Faces,Gauntlet Walk
black_fury_gift,Black Fury Gift,shifter,tribe_gift,Detect Taint,Body Wrack,Aggravated 1
body,Body,human,sorcerer,Withstand|Endure,Resilience,Resist Taint
bone_gnawer_gift,Bone Gnawer Gift,shifter,tribe_gift,Forgetful Mind,Ranged 2 <Stone>,Resist Taint
castigate,Castigate,wraith,arcanos,Detect Taint|Sense Angst|Sense Shadow,Disquiet|Shadow Coax,Sanctuary
celerity,Celerity,vampire,common,Disarm,Avoidance,Hasty Escape
child_of_gaia_gift,Child of Gaia Gift,shifter,tribe_gift,Healing Touch,Serenity,Silver Armor
contaminate,Contaminate,wraith,dark_arcanos,Sense Fetter|Taint,Rend the Lifeweb,Induce Catharsis
corax_gift,Corax Gift,shifter,fera_gift,Insight,Fire 2,Hasty Escape
curse,Curse,human,sorcerer,Forgetful Mind,Body Wrack,Paralyze
daimoinon,Daimoinon,vampire,clan_innate,Sense Desire,Hellborn Investiture,Balefire
death,Death,human,fallen_path,<Tainted> Silence,Insight,<Tainted> Decay
deimos,Deimos,vampire,clan_innate,Black Ichor,Dreamshape,Ranged 4 (Bile)
dementation,Dementation,vampire,clan_innate,Confusion,Visions,Derange|Passion
demonology,Demonology,human,fallen_path,Sense Demon|Scion of Evil,Umbra Sight,Subjugate
dominate,Dominate,vampire,common,Forgetful Mind,Obedience,Conditioning
embody,Embody,wraith,arcanos,Disembodied,Appear,Materialize
fatalism,Fatalism,wraith,arcanos,Insight|Sense Pathos,Visions,Cloak Sight
fenrir_gift,Fenrir Gift,shifter,tribe_gift,Razor Claws,Venom,Hero's Stand
fianna_gift,Fianna Gift,shifter,tribe_gift,Fast Healing,Woadling,Form of Vapor
flux,Flux,wraith,arcanos,Move Object|Sense Item,Shatter|Wither,Ranged 4 (Earth)
fortitude,Fortitude,vampire,common,Endure|Withstand,Resilience,Toughness
galliard,Galliard,shifter,auspice,Taunt,Dreamshape,Song of Rage
healer,Healer,human,sorcerer,Healing Touch,Serenity,Revive
hive_mind,Hive Mind,wraith,dark_arcanos,Detect Taint|Sense Angst|Sense Shadow,Telepathy,Subjugate
homid,Homid,shifter,breed,Avert,Avoidance,Paralyze
inhabit,Inhabit,wraith,arcanos,Sense Item|Withstand,Might,Dark Sword|Fabricate Armor
intimation,Intimation,wraith,arcanos,Sense Desire,Induce Sin,Craving
keening,Keening,wraith,arcanos,Passion,Ranged 2 (Sonic),Conditioning
larceny,Larceny,wraith,dark_arcanos,Fast Healing,Devour|Expel Corpus|Health Exchange|Paralyzing Touch,Toughness
lifeweb,Lifeweb,wraith,arcanos,Fetter Creation|Sense Fetter,Detect Fetter|Fetter Consumption,Disable
lupus,Lupus,shifter,breed,Snarl,Resilience,Frenzy Control
madness,Madness,human,fallen_path,<Tainted> Monsters,Derange,Horrid Reality
maleficence,Maleficence,wraith,dark_arcanos,Detect Taint|Scion of Evil,<Tainted> Silence,<Tainted> Horrid Reality
mind,Mind,human,sorcerer,Confusion,Telepathy,Obedience
mnemosynis,Mnemosynis,wraith,arcanos,Forgetful Mind,Telepathy,Obedience
moliate,Moliate,wraith,arcanos,Weaponry,Imitate,Resilience|Powerful Form
mortis,Mortis,vampire,clan_innate,Wither,Meld,Decay
natus,Natus,shifter,breed,Wither,Telepathy,Passion|Terror
necromancy,Necromancy,vampire,clan_innate,Insight,Umbra Sight,Umbra Drain
obfuscate,Obfuscate,vampire,common,Cloak,Mask of a Thousand Faces,Cloak Gathering
obtenebration,Obtenebration,vampire,clan_innate,Root|Tentacles,Terror,Form of Vapor
outrage,Outrage,wraith,arcanos,Stonehand Punch,Move Object|Realm Grasp,Aggravated 1
pandemonium,Pandemonium,wraith,arcanos,Confusion,Monsters,Avoidance|Root
patterns,Patterns,human,sorcerer,Shatter,Fabricate Armor,Disable
perception,Perception,human,sorcerer,Sense Item|Sense Essence,Read Magic|Sense Spirit,Detect Taint|Sense Confidence|Sense Desire
phantasm,Phantasm,wraith,arcanos,Cognizance,Dreamshape,Daze
philodox,Philodox,shifter,auspice,Sense Gnosis|Sense Item,Meditate,Toughness
potence,Potence,vampire,common,Shatter,Might,Brutal Strike
presence,Presence,vampire,common,Snarl,Entrancement,Majesty
protection,Protection,human,sorcerer,Avert,Cloak,Sanctuary
protean,Protean,vampire,clan_innate,Clawed Form: Wolf Mask|Razor Claws,Meld,Aggravated Claws
puppetry,Puppetry,wraith,arcanos,Control Voice,Control Body,Puppet Control
quietus,Quietus,vampire,clan_innate,Silence,Venom,Daze
ragabash,Ragabash,shifter,auspice,Confusion,Disembodied|Realm Grasp,Mimic
ratkin_gift,Ratkin Gift,shifter,fera_gift,Cloak,Monsters,Aggravated 1
red_talon_gift,Red Talon Gift,shifter,tribe_gift,Shatter,Beast Mind|Root,Fire 4
ruin,Ruin,human,fallen_path,<Tainted> Wither,Ranged 2 <Dark>,Brittle Bones
shadow_lord_gift,Shadow Lord Gift,shifter,tribe_gift,Disarm,Wounding Lies,Disable
tempest_weaving,Tempest Weaving,wraith,dark_arcanos,Cloak,Meld,Form of Vapor
silent_strider_gift,Silent Strider Gift,shifter,tribe_gift,Silence,Horrid Reality,Gauntlet Walk
silver_fang_gift,Silver Fang Gift,shifter,tribe_gift,Detect Taint,True Form,Obedience
spirit,Spirit,human,sorcerer,Resist Gauntlet,Cleanse,Exorcism
thaumaturgy_creo_ignem,Thaumaturgy: Creo Ignem,vampire,thaumaturgy,Fire 2,<Fire> Weapon,Fire 4
thaumaturgy_rego_aquam,Thaumaturgy: Rego Aquam,vampire,thaumaturgy,Silence,Fabricate Armor,Paralyze
thaumaturgy_rego_vitae,Thaumaturgy: Rego Vitae,vampire,thaumaturgy,Sense Vitae|Test Generation|Test Blood Bond,Ranged 2 <Blood>,Aggravated 1
thaumaturgy_path_of_the_defiler,Path of the Defiler,vampire,dark_thaumaturgy,Taint,Derange,Balefire
thaumaturgy_rego_dolor,Rego Dolor (Path of Pain),vampire,dark_thaumaturgy,Silence,Body Wrack,Horrid Reality
thaumaturgy_rego_manes,Rego Manes (Path of Spirit),vampire,dark_thaumaturgy,Scion of Evil|Sense Demon|Sense Spirit,Umbra Sight,Subjugate
thaumaturgy_rego_pestis,Rego Pestis (Path of Pestilence),vampire,dark_thaumaturgy,Wither,Venom,Brittle Bones
thaumaturgy_rego_phobos,Rego Phobos (Path of Fear),vampire,dark_thaumaturgy,Monsters,Dreamshape|Terror,Leech of Fear
theurge,Theurge,shifter,auspice,Release Spirit|Sense Spirit,Umbra Sight,Umbra Strike
usury,Usury,wraith,arcanos,Pathos Exchange|Paralyzing Touch,Devour|Expel Corpus|Health Exchange,Pathos Investment
valeren_healer,Valeren Healer,vampire,clan_innate,Healing Touch,Serenity,Revive
valeren_warrior,Valeren Warrior,vampire,clan_innate,Sense Max Health|Sense Mental|Sense Health,Body Wrack,Light Weapon|Vengeance of Samiel
vicissitude,Vicissitude,vampire,clan_innate,Weaponry,Imitate,Resilience|Powerful Form: Green and Black Spiked Mask
visceratika,Visceratika,vampire,clan_innate,Cloak|Clawed Form,Avoidance,Powerful Form|Resilience
warder_of_man_gift,Warder of Man Gift,shifter,tribe_gift,Pence from Heaven,Fabricate Armor,Cloak Sight
warrior,Warrior,human,sorcerer,Taunt,Might,Avoidance|Disarm
ahl_i_batin,Ahl-i-batin,human,fellowship,Visions,Mask of a Thousand Faces,Hasty Escape
craftmason,Craftmason,human,fellowship,Pence from Heaven,Meditate,Daze
messianic_voices,Messianic Voices,human,fellowship,Sense Demon|Silence,Ranged 2 (Holy),Majesty
old_faith,Old Faith,human,fellowship,Root,Wither,Entrancement|Passion
order_of_hermes,Order of Hermes,human,fellowship,Fire 2,True Form|Daze,Disembodied
spirit_talkers,Spirit Talkers,human,fellowship,Hallucination,Dreamshape,Umbra Sight
valdaermen,Valdaermen,human,fellowship,Snarl,Clawed Form|Powerful Form,Toughness
veneficti,Veneficti,human,fellowship,Sense Demon|Venom,Induce Sin,Silver Tongue
affinity,Affinity,human,bounty,Pence from Heaven,Taunt,Hypnotism
champion,Champion,human,bounty,Heal Self,Resilience,Avoidance|Disarm
discernment,Discernment,human,bounty,Detect Taint,Sense Amaranth|Sense Demon|Sense Rank,Cloak Sight
purity,Purity,human,bounty,Avert,Serenity,Cleanse
solace,Solace,human,bounty,Sense Angst|Sense Fetter|Sense Shadow,Detect Fetter|Fetter Consumption,Exorcism
spiritual,Spiritual,human,bounty,Sense Spirit|Resist Gauntlet,Umbra Sight,Umbra Strike
stasis,Stasis,human,claimed_drone,Cloak Gathering,Fabricate Armor,Toughness
weaver,Weaver,human,claimed_drone,Taint|True Form,Paralyze,Disable
onesong,Onesong,human,claimed_drone,Forgetful Mind|Visions,Telepathy,Conditioning|Entrancement
enticer,Enticer,human,claimed_fomori,Tentacles,<Tainted> Entrancement,Paralyze
ferectori,Ferectori,human,claimed_fomori,<Tainted> Snarl,Terror,Gauntlet Walk
gorehound,Gorehound,human,claimed_fomori,Fast Healing,<Tainted> Body Wrack,Might
toad,Toad,human,claimed_fomori,Ranged 2 <Acid>,Taint|Venom,Form of Vapor
gorgon,Gorgon,human,claimed_gorgon,Hallucination,Dreamshape,Gauntlet Walk|Umbra Sight
brash,Brash,human,talent,Taunt,Disarm,Avoidance
brawny,Brawny,human,talent,Shatter,Might,Brutal Strike
inquisitive,Inquisitive,human,talent,Sense Emotion,Sense Mental,Sense Vitality
sturdy,Sturdy,human,talent,Endure & Withstand,Resilience,Toughness
corruption,Corruption (Wyrm),shifter,wyrm_gift,Taint,Corrupted Powers,Subjugate
cunning,Cunning (Wyrm),shifter,wyrm_gift,Smell Fear,Cloak Gathering,Hidden Taint
defiling,Defiling (Wyrm),shifter,wyrm_gift,Detect Taint|Scion of Evil,Induce Sin,Tainted Induce Frenzy|Terror
fear,Fear (Wyrm),shifter,wyrm_gift,Sense Confidence,Horrid Reality,Disable
madness_wyrm,Madness (Wyrm),shifter,wyrm_gift,Tainted Confusion,Tainted Derange,Tainted Decay
strength,Strength (Wyrm),shifter,wyrm_gift,Hide of the Wyrm,Totemic Form|Resilience,Balefire
nephandi,Nephandi,human,fellowship,Ranged 2 <Void>,Induce Frenzy|Taint,Hidden Taint
khan_gift,Khan Gift,shifter,fera_gift,Razor Claws,Fabricate Armor,Ranged 4 <Sonic>
simba_gift,Simba Gift,shifter,fera_gift,Silence,Fire 2,Obedience
gurahl_gift,Gurahl Gift,shifter,fera_gift,Healing Touch,Disquiet,Revive
umfalla,Umfalla (Purger),shifter,wyrm_gift,<Tainted> Venom,<Tainted> Derange,<Tainted> Brittle Bones
mokole_gift,Mokolé Gift,shifter,fera_gift,Disarm,Fire 2,Resilience|Totemic Form
nagah_gift,Nagah Gift,shifter,fera_gift,Forgetful Mind,Venom,Chameleon
rokea_gift,Rokea Gift,shifter,fera_gift,Detect Taint,Venom,Resist Taint
abombwe,Abombwe,vampire,clan_innate,Snarl,Clawed Form|Powerful Form: African Cat,Aggravated Claws
mytherceria,Mytherceria,vampire,clan_innate,Confusion,Meditate,Gauntlet Walk
ogham,Ogham,vampire,clan_innate,Drain the Earth,Woadling,Disable
serpentis,Serpentis,vampire,clan_innate,Fast Healing,Resilience,Paralyze
spiritus,Spiritus,vampire,clan_innate,Release Spirit|Sense Spirit,Umbra Sight,Clawed Form: Cat Mask|Powerful Form
thaumaturgy_rego_viridi,Thaumaturgy: Rego Viridi,vampire,thaumaturgy,Poison Immunity|Root,Natural Armor,Hero's Stand`,

    merits: `merit_id,merit_name,merit_level,faction_restriction,can_purchase_multiple,description,special_notes
adept,Adept,1,,false,Additional production item per check-in (except Alchemy),
antiquarian,Antiquarian,1,,false,Attunement pool increased by 4 points,
averted_weakness,Averted Weakness,2,vampire,false,Do not suffer clan weakness,Gargoyles/Cappadocians/Nosferatu cannot take
delirium,Delirium,1,human,false,When witnessing undeniably supernatural events: lose reality grip (Confusion) or Frenzy (no Virtue loss) - memory of event erased. Spend Willpower to resist for 10 min. Cannot take if Unveiled. May remove at Check-In.,Does not increase cost of future merits nor do other merits increase the cost of this one. Commoners may take this for free.
doomslayer,Doomslayer,2,wraith,true,Use Dark Arcanoi without Catharsis,Can purchase multiple times
eidolon,Eidolon,1,wraith,false,Leave Catharsis after 5 minutes instead of 10,
enhanced_blood_buff,Enhanced Blood Buff,1,vampire,false,Spend 3 Energy for Augment 1 for 10 minutes,
escape_artist,Escape Artist,1,,false,Gain Escape power - slip free of restraints in 60 seconds,
font_of_sustenance,Font of Sustenance,1,ghoul,false,Your blood worth one additional Vitae per Health once per event,
hardy,Hardy,1,,false,Resist one status per day,
healthy,Healthy,1,,false,Maximum health increased by 2,
herd,Herd,1,vampire,true,Source of vitae outside town,Can purchase multiple times
hidden_amaranth,Hidden Amaranth,1,vampire,false,Always answer Sense Amaranth with Zero,
hypnotist,Hypnotist,1,,false,Gain Hypnotism power for truth-telling,
income,Income,1,,true,Gain 6 copper per check-in (or 1 Bit for wraiths),Can purchase multiple times
kinfolk,Kinfolk,3,non-shifter,false,Related to shifter tribe - select specific tribe,Counts toward the cost of future merits
averted_yava,Averted Yava,1,shifter,false,Negates the first Yava weakness,
lost_soul,Lost Soul,2,shifter|vampire,false,Option to become wraith when you die,
medium,Medium,1,non-wraith,false,Can hear the Umbra,
misplaced_heart,Misplaced Heart,1,vampire,false,Heart relocated to arm or leg - choose location,
mix_morph,Mix Morph,1,shifter,false,Use claws without mask but no war form augment,
moon_ties,Moon Ties,2,shifter,false,Complex auspice benefits and foibles based on lunar phase,
nimble,Nimble,1,,false,Resist one damage attack per day,
oracle,Oracle,2,,false,Receive prophecy at check-in,Requires: Theurge/Dementation 1/Fatalism 1/Guidance 3
pale_aura,Pale Aura,1,,false,Answer Sense Faction as Human; answer Yes to Sense Living; treated as if you have Vitality,
steel_trap,Steel Trap,1,,false,Aware when targeted by Forgetful Mind,
strong_will,Strong Will,1,,false,Mental powers last 5 minutes instead of 10,
tainted_soul,Tainted Soul,1,,false,Permanently tainted,
taste_of_oblivion,Taste of Oblivion,2,wraith,false,When drained while tainted causes catharsis in drainer,Only active while Tainted
umbral_affinity,Umbral Affinity,1,shifter,false,Step Sideways takes 30 seconds instead of 60,
unbondable,Unbondable,2,human,false,Must be fed blood three times (at least 10 min apart) from the same Vampire during the same event to become Blood Bound instead of the usual twice. If purchased while already Blood Bound: does not invalidate existing Blood Bonds - applies to future attempts only.,Lost if no longer Human`,

    xpCosts: `item_type,base_cost,multiplier,notes
changing_road,1,0,1 XP to change vampire road
currency_copper,1,0,4 Copper costs 1 XP (may only be purchased with starting freebie points)
currency_silver,3,0,1 Silver costs 3 XP (may only be purchased with starting freebie points)
energy,3,0,3 XP per dot  
lore_common,3,0,Common Lore costs 3 XP
lore_faction,6,0,Faction Lore costs 6 XP
lore_rare,9,0,Rare Lore costs 9 XP
lore_uncommon,6,0,Uncommon Lore costs 6 XP
merit,3,1,3 XP + 3 per Merit Level (first merit FREE for humans)
power_innate_level_1,3,0,Level 1 Innate/Corrupt Powers cost 3 XP (includes Dark Arcanoi for Wraiths)
power_innate_level_2,6,0,Level 2 Innate/Corrupt Powers cost 6 XP (includes Dark Arcanoi for Wraiths)
power_innate_level_3,9,0,Level 3 Innate/Corrupt Powers cost 9 XP (includes Dark Arcanoi for Wraiths)
power_learned_level_1,6,0,Level 1 Learned Powers cost 6 XP
power_learned_level_2,9,0,Level 2 Learned Powers cost 9 XP
power_learned_level_3,12,0,Level 3 Learned Powers cost 12 XP
skill_level_1,2,0,Level 1 Skills cost 2 XP
skill_level_2,4,0,Level 2 Skills cost 4 XP
skill_level_3,6,0,Level 3 Skills cost 6 XP
virtue,2,0,2 XP per dot
willpower,6,0,6 XP per dot`,

    lores: `lore_id,lore_name,category,cost_type,faction_restrictions,subfaction_restrictions,description
general_demon,Demon Lore,faction,lore_faction,,,"General knowledge about demons, their infernal hierarchies, and their influence on the mortal world"
general_fae,Fae Lore,faction,lore_faction,,,"General knowledge about the fae, changelings, the Dreaming, and the nature of glamour"
general_mage,Mage Lore,faction,lore_faction,,,"General knowledge about awakened magic, the Traditions, and the nature of reality"
general_shifter,Shifter Lore,faction,lore_faction,,,"General knowledge about shifter society, the Litany, tribal structures, and the war against the Wyrm"
general_spirit,Spirit Lore,faction,lore_faction,,,"General knowledge about spirits, the umbra, and the interaction between spiritual and physical realms"
general_vampire,Vampire Lore,faction,lore_faction,,,"General knowledge about vampire society, the Masquerade, basic clan structures, and kindred politics"
general_wraith,Wraith Lore,faction,lore_faction,,,"General knowledge about wraith society, the Shadowlands, Hierarchy, and the nature of death"
fomori_lore,Fomori Lore,common,lore_common,,"","Knowledge of humans possessed by Banes and corrupted by the Wyrm"
messianic_voices,Messianic Voices Lore,common,lore_common,,"","Knowledge of the faithful tradition and their divine calling"
old_faith,Old Faith Lore,common,lore_common,,"","Knowledge of the ancient pagan traditions and nature worship"
order_hermes,Order of Hermes Lore,common,lore_common,,"","Knowledge of the formal magical tradition and hermetic practices"
spirit_talkers,Spirit Talkers Lore,common,lore_common,,"","Knowledge of the shamanic tradition and spirit communication"
valdaermen,Valdaermen Lore,common,lore_common,,"","Knowledge of the Northern European mystical tradition"
tribe_black_fury,Black Fury Lore,common,lore_common,,"","Knowledge of the Black Fury tribe, their feminine rage, and Amazon heritage"
tribe_bone_gnawer,Bone Gnawer Lore,common,lore_common,,"","Knowledge of the Bone Gnawer tribe, their urban survival, and connection to the downtrodden"
tribe_child_of_gaia,Child of Gaia Lore,common,lore_common,,"","Knowledge of the Child of Gaia tribe, their peaceful nature, and healing practices"
tribe_fenrir,Fenrir Lore,common,lore_common,,"","Knowledge of the Fenrir tribe, their Norse heritage, and warrior culture"
tribe_fianna,Fianna Lore,common,lore_common,,"","Knowledge of the Fianna tribe, their Celtic heritage, and storytelling traditions"
tribe_shadow_lord,Shadow Lord Lore,common,lore_common,,"","Knowledge of the Shadow Lords tribe, their political machinations, and Eastern European heritage"
tribe_silver_fang,Silver Fang Lore,common,lore_common,,"","Knowledge of the Silver Fangs tribe, their royal heritage, and leadership struggles"
warder_of_man,Warder of Man Lore,common,lore_common,,"","Knowledge of the Warder of Man tribe, their urban adaptation, and technology use"
clan_brujah,Brujah Lore,common,lore_common,,"","Knowledge of Clan Brujah, their passion, idealism, and revolutionary nature"
clan_cappadocian,Cappadocian Lore,common,lore_common,,"","Knowledge of the extinct Clan Cappadocian, their death magic, and mysterious fate"
clan_gangrel,Gangrel Lore,common,lore_common,,"","Knowledge of Clan Gangrel, their animalistic nature, and independence"
clan_lasombra,Lasombra Lore,common,lore_common,,"","Knowledge of Clan Lasombra, their shadow manipulation, and Sabbat leadership"
clan_malkavian,Malkavian Lore,common,lore_common,,"","Knowledge of Clan Malkavian, their madness, and prophetic insights"
clan_nosferatu,Nosferatu Lore,common,lore_common,,"","Knowledge of Clan Nosferatu, their information networks, and hideous curse"
clan_ravnos,Ravnos Lore,common,lore_common,,"","Knowledge of Clan Ravnos, their illusions, and nomadic culture"
clan_toreador,Toreador Lore,common,lore_common,,"","Knowledge of Clan Toreador, their artistic passion, and aesthetic obsessions"
clan_tremere,Tremere Lore,common,lore_common,,"","Knowledge of Clan Tremere, their blood sorcery, and rigid hierarchy"
clan_ventrue,Ventrue Lore,common,lore_common,,"","Knowledge of Clan Ventrue, their leadership, and blue-blood traditions"
drones_lore,Drones Lore,uncommon,lore_uncommon,,"","Knowledge of the Technocracy's automated servants and surveillance systems"
gorgons_lore,Gorgons Lore,uncommon,lore_uncommon,,"","Knowledge of the ancient petrifying creatures and their modern manifestations"
craftmason_lore,Craftmason Lore,uncommon,lore_uncommon,,"","Knowledge of the builder tradition and their architectural mysticism"
veneficti_lore,Veneficti Lore,uncommon,lore_uncommon,,"","Knowledge of the poison masters and their deadly arts"
tribe_black_spiral_dancer,Black Spiral Dancer Lore,uncommon,lore_uncommon,,"","Knowledge of the corrupted tribe serving the Wyrm"
corax_lore,Corax Lore,uncommon,lore_uncommon,,"","Knowledge of the wereraven scouts and messengers"
ratkin_lore,Ratkin Lore,uncommon,lore_uncommon,,"","Knowledge of the wererats and their urban territories"
tribe_red_talon,Red Talon Lore,uncommon,lore_uncommon,,"","Knowledge of the Red Talon tribe, their hatred of humanity, and lupus heritage"
tribe_silent_strider,Silent Strider Lore,uncommon,lore_uncommon,,"","Knowledge of the Silent Striders tribe, their wandering nature, and Egyptian curse"
clan_assamite,Assamite Lore,uncommon,lore_uncommon,,"","Knowledge of Clan Assamite, their curse, and their role as judges and warriors"
clan_baali,Baali Lore,uncommon,lore_uncommon,,"","Knowledge of the demon-worshipping Baali and their infernal practices"
the_senate,The Senate Lore,uncommon,lore_uncommon,,"","Knowledge of the vampire political body and their governance structures"
lamia_lore,Lamia Lore,uncommon,lore_uncommon,,"","Knowledge of the serpentine bloodline and their ancient mysteries"
clan_tzimisce,Tzimisce Lore,uncommon,lore_uncommon,,"","Knowledge of Clan Tzimisce, their fleshcrafting, and territorial nature"
grim_legion_lore,Grim Legion Lore,common,lore_common,,"","Knowledge of the Grim Legion, wraith protectors and enforcers"
skeletal_legion_lore,Skeletal Legion Lore,common,lore_common,,"","Knowledge of the Skeletal Legion and their ancient traditions"
iron_legion_lore,Iron Legion Lore,common,lore_common,,"","Knowledge of the Iron Legion and their military discipline"
emerald_legion_lore,Emerald Legion Lore,common,lore_common,,"","Knowledge of the Emerald Legion and their mystical practices"
legion_of_paupers_lore,Legion of Paupers Lore,common,lore_common,,"","Knowledge of the Legion of Paupers and the downtrodden wraiths"
harbingers_guild_lore,Harbingers Lore,common,lore_common,,"","Knowledge of the Harbingers guild and their role as messengers"
chanteurs_guild_lore,Chanteurs Lore,common,lore_common,,"","Knowledge of the Chanteurs guild and their artistic traditions"
proctors_guild_lore,Proctors Lore,common,lore_common,,"","Knowledge of the Proctors guild and their enforcement role"
lifeliners_guild_lore,Lifeliners Lore,common,lore_common,,"","Knowledge of the Lifeliners guild and their connection to life"
sandmen_guild_lore,Sandmen Lore,common,lore_common,,"","Knowledge of the Sandmen guild and dream manipulation"
puppeteers_guild_lore,Puppeteers Lore,common,lore_common,,"","Knowledge of the Puppeteers guild and their control techniques"
usurers_guild_lore,Usurers Lore,common,lore_common,,"","Knowledge of the Usurers guild and their economic networks"
penitent_legion_lore,Penitent Legion Lore,uncommon,lore_uncommon,,"","Knowledge of the Penitent Legion and their redemptive focus"
silent_legion_lore,Silent Legion Lore,uncommon,lore_uncommon,,"","Knowledge of the Silent Legion and their secretive nature"
pardoners_guild_lore,Pardoners Lore,uncommon,lore_uncommon,,"","Knowledge of the Pardoners guild and their absolution rituals"
artificers_guild_lore,Artificers Lore,uncommon,lore_uncommon,,"","Knowledge of the Artificers guild and their craftsmanship"
alchemists_guild_lore,Alchemists Lore,uncommon,lore_uncommon,,"","Knowledge of the Alchemists guild and their transmutation"
mnemoi_guild_lore,Mnemoi Lore,uncommon,lore_uncommon,,"","Knowledge of the Mnemoi guild and their memory preservation"
oracles_guild_lore,Oracles Lore,uncommon,lore_uncommon,,"","Knowledge of the Oracles guild and their prophetic visions"
haunters_guild_lore,Haunters Lore,uncommon,lore_uncommon,,"","Knowledge of the Haunters guild and their territorial bonds"
heretics_lore,Heretics Lore,uncommon,lore_uncommon,,"","Knowledge of the Heretics and their spiritual resistance"
renegades_lore,Renegades Lore,uncommon,lore_uncommon,,"","Knowledge of the Renegades and their political rebellion"
legion_of_fate_lore,Legion of Fate Lore,rare,lore_rare,,"","Knowledge of the Legion of Fate and their supernatural purpose"
masquers_guild_lore,Masquers Lore,rare,lore_rare,,"","Knowledge of the Masquers guild and identity manipulation"
monitors_guild_lore,Monitors Lore,rare,lore_rare,,"","Knowledge of the Monitors guild and surveillance networks"
solicitors_guild_lore,Solicitors Lore,rare,lore_rare,,"","Knowledge of the Solicitors guild and legal intrigue"
specters_lore,Specters Lore,rare,lore_rare,,"","Knowledge of Specters and the twisted servants of oblivion"
ahl_i_batin,Ahl-i-Batin Lore,rare,lore_rare,,"","Knowledge of the Middle Eastern mage tradition and their mystical practices"
ananasi_lore,Ananasi Lore,rare,lore_rare,,"","Knowledge of the werespider shapeshifters and their web of secrets"
bagheera_lore,Bagheera Lore,rare,lore_rare,,"","Knowledge of the Bagheera werepanther tribe and their nobility"
bastet_lore,Bastet Lore,rare,lore_rare,,"","Knowledge of Bastet society and gifts"
bubasti_lore,Bubasti Lore,rare,lore_rare,,"","Knowledge of the Bubasti werecat tribe and their Egyptian heritage"
celican_lore,Celican Lore,rare,lore_rare,,"","Knowledge of the Celican werecat tribe and their forest domains"
swara_lore,Swara Lore,rare,lore_rare,,"","Knowledge of the Swara werecat tribe and their Asian territories"
clan_giovanni,Giovanni Lore,rare,lore_rare,,"","Knowledge of Clan Giovanni, their necromancy, and merchant empire"
clan_salubri,Salubri Lore,rare,lore_rare,,"","Knowledge of the extinct Clan Salubri, their healing arts, and tragic fate"`,

    shadowArchetypes: `archetype_id,archetype_name,description,rp_examples,thorn_options
abuser,Abuser,This Shadow represents the battered inner child who has come full circle grown up out of their terrible beginnings to inflict more pain on others. When dominant this Shadow uses their power to abuse others or their Psyche.,Violently lashing out demanding servitude methodically inflicting pain and suffering,Brutal Strike|Hallucination
betrayer,Betrayer,This Shadow takes perverse pleasure in wrecking the Psyche's relationships with others. The Betrayer can be patient and may take years to spin a long scheme that destroys trust at the worst possible moment.,Sharing secrets with people who you know shouldn't have them attacking the Psyche's allies during a fight,Despair|Silver Tongue
delusional,Delusional,The Delusional Shadow will try to unmoor you from reality by making you question everything around you. Why are people talking to the air? Did no one hear that very loud noise? How do you know what to believe? Can you trust your senses or your instincts? If nothing can be trusted you're more likely to listen to what your Shadow tells you.,Questioning everything being stubborn about beliefs,Hallucination|Horrid Reality
director,Director,This Shadow plays the long game and attempts to manipulate people like pieces on a chessboard. A Director Shadow has a great plan which usually involves a descent into Oblivion while doing great harm to everyone the Psyche ever loved. While in Catharsis do whatever is necessary to further your Shadow's plans.,Threatening coercing blackmailing doing whatever you can to convince others to complete your goals making allies who will help your schemes being bossy,Smell Fear|Taunt
exhibitor,Exhibitor,The Exhibitor seeks to find out everyone's weaknesses deepest desires and darkest secrets and expose them all. The Shadow's goal is to embarrass and humiliate pushing the Psyche into doing things it ordinarily would not do creating situations where weaknesses are exposed or divulging what was supposed to be secret information. So what if everything wasn't exactly true? The show was worth it.,Publicly accusing another character for a taboo act writing a harmful rumor on a blackboard exposing secrets,Sense Confidence|True Form
impulsive,Impulsive,The Impulsive Shadow tells you that there is no need to think about the risks or possible consequences. Don't just think about doing something go do it. What could possibly go wrong?,Stealing trading for things even if you wouldn't normally saying the first thing that comes to mind during conversations,Decay|Mimic
inquisitor,Inquisitor,Everyone has something to hide and the Inquisitor aims to uncover it all by any means necessary. If trickery coercion and threats don't work then perhaps pain will do the trick. The Inquisitor is not afraid to make things public especially when someone is hesitant to admit to the things they are guilty of. Once this information is acquired the Shadow attempts to weaponize it to drive others toward Oblivion,Torturing characters to garner information and secrets from them orchestrating a witch-hunt to find out how your target reacts to such a thing,True Form|Wounding Lies
martyr,Martyr,The Martyr encourages the Psyche to give of itself. Not out of nobility though but because it is able to take pain better. And when it is done and over with the Martyr will point out how fruitless it all was. It slowly undermines the meaning of giving of oneself. When in control it tries to maneuver the Psyche into situations in which it will have to give something up no matter what,Never retreating from a fight offering to pay for things when you don't have the money taking on responsibilities that you can't fully bear,Hero's Stand|Mass Taunt
monster,Monster,The monster is a foul and unknowable thing. Of all the Shadows the Monster most favors direct destruction lashing out at everything around it. The Monster does not act mindlessly but its motivations are usually opaque. While in Catharsis this Shadow might try to physically harm as many people around it as possible or pick a singular victim and see how much anguish they can cause them,Aggressive reactions when unnecessary attacking people without much reason speaking bluntly about sensitive topics,Brittle Bones|Frenzy Control
paranoid,Paranoid,The Paranoid is the Psyche's only friend as everyone else is conspiring against the Wraith. Smiles and joyful greetings are merely facades to disguise their true feelings toward the Wraith. When in control the Paranoid tries to enact vengeance for previous insults real or not,Looking over your shoulder constantly avoiding staying in the same place for too long always assuming someone means you harm,Cloak Gathering|Meld
parent,Parent,Overprotective loving and caring this Shadow wants you to love only them and if you don't listen they'll make you feel guilty for not listening. They know your dirty thoughts and vile secrets but they still love you though no one else could ever love such a monster. When in power this Shadow openly seeks to protect other Wraiths and instill guilt for the things they've done. They will also attempt to destroy any and all relationships the Psyche has because no one can love them more than their Shadow,Teaching other characters things about your Psyche that they will have issues with pushing people through their trauma before they are ready,Cloak Gathering|Tainted Revive
pessimist,Pessimist,The Pessimist will continually bear bad news to the Psyche about any number of things real or imagined. While in control it does its best to dissuade the Wraith's companions from doing anything that might be beneficial to the Psyche. This Shadow's aim is to wear down the Psyche's resolve to resist the pull of Oblivion,Playing devil's advocate to the detriment to those around you dismissing hopeful outcomes as impossible foundering others' hopes and dreams,Horrid Reality|Paralyze
rationalist,Rationalist,This Shadow is the reasoning thinking person's Shadow. They calmly discuss your situation with you gently explaining why you should do what they want and offering totally logical reasons for doing so. They're not interested in openly lying to you. Instead they riddle your mind with doubts – doubts that only they can allay. When in power this Shadow creates conditions that prove their various postulates. They also advise other Wraiths trying to trick them into logical behavior that serves their descent to Oblivion,Explaining why a beneficial action would be harmful in the long term discussing how a harmful action would be helpful over time,Majesty|Sense Confidence
teacher,Teacher,The Teacher has seen it all done it all knows it all and is willing to teach you too. Make sure you're ready to learn because oftentimes anguish is the best instructor. Don't worry if the test feels impossible the Teacher knows exactly how this will end,Instructing other characters in a way that may not actually benefit them in the long term using unfortunate situations as punishing lessons without offering to assist in their resolution,Tainted Healing Touch|Terror
thinker,Thinker,This Shadow is intellectual and emotionless preferring to take time and think through all the possibilities before choosing to act. Snap decisions can ruin progress towards long-term goals so it's better to avoid missteps. Everything around you will certainly wait for your decision and freezing in a fast-paced situation never hurt anyone,Coming up with unnecessary contingencies and convincing others that they are necessary freezing during a moment of importance attempting to get others to consider the consequences of their actions prior to acting,Frenzy Control|Paralyze`,

    passions: `passion_id,passion_name,example_emotions
anger,Anger,Fury|revenge|animosity
fear,Fear,Terror|panic|cowardice|anxiety
hate,Hate,Spite|jealousy|loathing|disgust
love,Love,Friendship|romance|affection
pain,Pain,Suffering|depression|sorrow|guilt
pleasure,Pleasure,Joy|excitement|comfort`
  };

  // ==================
  // DATA PARSING
  // ==================
  const rulesCharacter = currentMode === 'creation' ? newCharacter : currentMode === 'character' ? characters[currentCharacterIndex] : null;
  const ananasiRulesActive = isAnanasi2026(rulesCharacter);
  const bastetRulesActive = isBastet2026(rulesCharacter);
  const grondrRulesActive = isGrondr2026(rulesCharacter);
  const gurahlRulesActive = isGurahl2026(rulesCharacter);
  const ratkinRulesActive = isRatkin2026(rulesCharacter);
  const coraxRulesActive = isCorax2026(rulesCharacter);
  const gameData = useMemo(() => {
    const parseCSV = (csvString) => {
      const lines = csvString.trim().split('\n');
      const headers = lines[0].split(',');
      return lines.slice(1).map(line => {
        const values = line.split(',');
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = values[index] || '';
        });
        return obj;
      });
    };

    return {
      factions: parseCSV(gameDataCSV.factions),
      subfactions: parseCSV(gameDataCSV.subfactions),
      skills: parseCSV(gameDataCSV.skills),
      powerTrees: powerTreesForRules(parseCSV(gameDataCSV.powerTrees), ananasiRulesActive, bastetRulesActive, grondrRulesActive, gurahlRulesActive, ratkinRulesActive, coraxRulesActive),
      merits: parseCSV(gameDataCSV.merits),
      xpCosts: parseCSV(gameDataCSV.xpCosts),
      lores: parseCSV(gameDataCSV.lores),
      shadowArchetypes: parseCSV(gameDataCSV.shadowArchetypes),
      passions: parseCSV(gameDataCSV.passions)
    };
  }, [gameDataCSV.factions, gameDataCSV.subfactions, gameDataCSV.skills, gameDataCSV.powerTrees, gameDataCSV.merits, gameDataCSV.xpCosts, gameDataCSV.lores, gameDataCSV.shadowArchetypes, gameDataCSV.passions, ananasiRulesActive, bastetRulesActive, grondrRulesActive, gurahlRulesActive, ratkinRulesActive, coraxRulesActive]);

  // Android-friendly scroll to top function
  const scrollToTop = useCallback(() => {
    // Multiple methods for maximum Android compatibility
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    
    // Additional Android WebView compatibility
    if (window.AndroidScrollFix) {
      window.AndroidScrollFix.scrollToTop();
    }
    
    // Force immediate scroll for some Android browsers
    setTimeout(() => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }, 10);
  }, []);

  // Lore Search Function - moved after gameData initialization
  const searchLore = useCallback((query) => {
    if (!query.trim()) {
      setLoreSearchResults([]);
      return;
    }
    
    const searchTerm = query.toLowerCase();
    const results = gameData.lores.filter(lore => 
      (lore.lore_name && lore.lore_name.toLowerCase().includes(searchTerm)) ||
      (lore.description && lore.description.toLowerCase().includes(searchTerm)) ||
      (lore.category && lore.category.toLowerCase().includes(searchTerm))
    );
    
    setLoreSearchResults(results);
  }, [gameData.lores]);
  
  // Handle lore search input change
  const handleLoreSearch = useCallback((query) => {
    setLoreSearchQuery(query);
    searchLore(query);
  }, [searchLore]);

  // ========================
  // CHARACTER CREATION
  // ========================
  const createBlankCharacter = () => ({
    id: Date.now() + Math.random(),
    name: '',
    player: '',
    faction: '',
    subfaction: '',
    selectedChangingBreed: '',
    clan: '',
    breed: '',
    auspice: '',
    tribe: '',
    guild: '', // For wraith guild selection
    legion: '', // For wraith legion selection (Legion/Heretic/Renegade)
    fellowship: null, // For sorcerer fellowship selection
    selectedClan: null, // For ghoul clan selection
    created: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    checkInCount: 0,
    stats: {
      health: 10,
      maxHealth: 10,
      willpower: 1,
      energy: 10,
      maxEnergy: 10,
      virtue: 7,
      virtueType: 'Humanity',
      energyType: 'Vitality'
    },
    skills: {},
    powers: {},
    merits: {},
    lores: [],
    notes: '',
    advancementHistory: [],
    xpHistory: [], // Track all XP changes with notes
    totalXP: 27,
    xpSpent: 0,
    freebieXP: 27,
    generation: 10,
    amaranthCount: 0, // Track number of times vampire has committed amaranth
    innateTreeIds: [],
    fundamentalPowers: [],
    shadowArchetype: '', // For wraith shadow archetype selection
    thornOptions: [], // Available thorn options from shadow archetype
    selectedThorn: '', // Selected thorn option
    selectedPassions: [], // Two passions selected by wraith during character creation
    deedname: '', // For shifter deed name
    sire: '', // For vampire sire name
    kinfolkTribe: null, // For Kinfolk merit tribe selection
    mixedSubfaction: null, // For Gorgon/Fomori mixed heritage (sorcerer, ghoul, kinfolk)
    claimedStatus: null, // 'gorgon', 'fomori', or null
    selectedFomoriTree: null, // Which fomori tree if claimed by fomori
    claimedInnateTreeIds: [], // Additional innate trees from claimed status
    firstMeritFree: false,
    validationErrors: [],
    buildPlans: [],
    teachingsReceived: [],
    teachingsGiven: [],
    selfNerfs: [], // For storing flaws, derangements, mutations, and permataint
    sharedWith: [], // For character sharing
    factionChanges: [], // For tracking faction transformations
    tempFactionChangePowers: 0, // Track free powers to assign after faction change
    inventory: { coin: { silvers: 5, coppers: 0 }, items: [] },
    freebieWizardComplete: false,
    version: '0.3.3' // Current version for data migration
  });

  // Handle faction selection with official base stats
  const handleFactionChange = (character, factionId) => {
    const faction = gameData.factions.find(f => f.faction_id === factionId);
    if (!faction) return character;

    const baseCharacter = {
      ...character,
      faction: factionId,
      subfaction: '',
      stats: {
        health: parseInt(faction.base_health),
        maxHealth: parseInt(faction.base_health),
        willpower: parseInt(faction.base_willpower),
        energy: parseInt(faction.base_energy),
        maxEnergy: parseInt(faction.base_energy),
        virtue: parseInt(faction.base_virtue),
        virtueType: faction.virtue_type,
        energyType: faction.energy_type
      },
      fundamentalPowers: faction.fundamental_powers ? faction.fundamental_powers.split('|') : [],
      firstMeritFree: factionId === 'human'
    };

    // Special handling for Wraith and Vampire factions - clear innate trees for custom selection
    const updatedCharacter = (factionId === 'wraith' || factionId === 'vampire') ? {
      ...baseCharacter,
      innateTreeIds: []
    } : baseCharacter;

    return updatedCharacter;
  };

  // Assign free lore during character creation based on faction and subfaction
  const assignFreeLore = (character) => {
    const freeLoreIds = [];
    
    // Debug logging
    console.log('assignFreeLore called for character:', {
      faction: character.faction,
      subfaction: character.subfaction,
      innateTreeIds: character.innateTreeIds
    });
    
    // Assign faction lore if available
    const factionLoreId = `general_${character.faction}`;
    const factionLore = gameData.lores.find(lore => lore.lore_id === factionLoreId);
    if (factionLore) {
      freeLoreIds.push(factionLoreId);
      console.log('Added faction lore:', factionLoreId);
    }
    if (isBastet2026(character)) freeLoreIds.push('bastet_lore');
    if (isBastet2026(character) && character.subfaction === 'bubasti' && character.bastetSenateLore) {
      freeLoreIds.push('the_senate');
    }

    // Assign wraith legion and guild lore
    if (character.faction === 'wraith') {
      if (character.legion) {
        const legionLoreId = `${character.legion}_lore`;
        if (gameData.lores.find(l => l.lore_id === legionLoreId)) {
          freeLoreIds.push(legionLoreId);
        }
      }
      if (character.guild) {
        const guildLoreId = `${character.guild}_lore`;
        if (gameData.lores.find(l => l.lore_id === guildLoreId)) {
          freeLoreIds.push(guildLoreId);
        }
      }
    }

    // Assign subfaction-specific lore
    if (character.subfaction) {
      // Check for tribal lore (Garou tribes)
      const tribalLoreId = `tribe_${character.subfaction}`;
      const tribalLore = gameData.lores.find(lore => lore.lore_id === tribalLoreId);
      if (tribalLore && !isBastet2026(character)) {
        freeLoreIds.push(tribalLoreId);
        console.log('Added tribal lore:', tribalLoreId);
      }
      
      // Check for clan lore (vampire clans)
      const clanLoreId = `clan_${character.subfaction}`;
      const clanLore = gameData.lores.find(lore => lore.lore_id === clanLoreId);
      if (clanLore) {
        freeLoreIds.push(clanLoreId);
        console.log('Added clan lore:', clanLoreId);
      }
      
      // Check for Fera lore (uses {fera_name}_lore pattern)
      const feraLoreId = `${character.subfaction}_lore`;
      const feraLore = gameData.lores.find(lore => lore.lore_id === feraLoreId);
      if (feraLore && !isBastet2026(character)) {
        freeLoreIds.push(feraLoreId);
        console.log('Added fera lore:', feraLoreId);
      }
      
      // Special cases for specific subfactions
      if (character.subfaction === 'sorcerer') {
        // Sorcerers get lore for their fellowship if they have one, plus Mage Lore
        if (character.fellowship) {
          const fellowshipLoreId = `${character.fellowship}_lore`;
          const fellowshipLore = gameData.lores.find(lore => lore.lore_id === fellowshipLoreId);
          if (fellowshipLore) {
            freeLoreIds.push(fellowshipLoreId);
            console.log('Added fellowship lore:', fellowshipLoreId);
          }
          
          // Also give Mage Lore when a fellowship is selected
          freeLoreIds.push('general_mage');
          console.log('Added mage lore for sorcerer');
        }
      }
      
      // Special case for Gifted Kinfolk - they get tribal lore from their selected tribe
      if (character.subfaction === 'kinfolk') {
        // Gifted Kinfolk get Shifter Lore automatically (they're human but need shifter knowledge)
        freeLoreIds.push('general_shifter');
        console.log('Added shifter lore for kinfolk');
        
        // Find the tribal tree they selected (excluding 'homid' which all kinfolk get)
        if (character.innateTreeIds) {
          const tribalTreeId = character.innateTreeIds.find(treeId => treeId !== 'homid');
          console.log('Kinfolk tribal tree found:', tribalTreeId);
          if (tribalTreeId) {
            // Handle Fera lore (e.g., 'bubasti_gift' -> 'bubasti_lore')
            const feraLoreId = `${tribalTreeId.replace('_gift', '')}_lore`;
            const feraLore = gameData.lores.find(lore => lore.lore_id === feraLoreId);
            if (feraLore) {
              freeLoreIds.push(feraLoreId);
              console.log('Added kinfolk fera lore:', feraLoreId);
            } else {
              // Handle Garou tribal lore (e.g., 'black_fury_gift' -> 'tribe_black_fury')
              const tribalLoreId = `tribe_${tribalTreeId.replace('_gift', '')}`;
              const tribalLore = gameData.lores.find(lore => lore.lore_id === tribalLoreId);
              if (tribalLore) {
                freeLoreIds.push(tribalLoreId);
                console.log('Added kinfolk tribal lore:', tribalLoreId);
              } else {
                console.log('No lore found for tribal tree:', tribalTreeId);
              }
            }
          }
        }
      }
      
      // Kinfolk merit: gives Shifter Lore + tribal lore for the selected tribe
      if (character.merits?.kinfolk && character.kinfolkTribe) {
        freeLoreIds.push('general_shifter');
        const feraLoreId = `${character.kinfolkTribe}_lore`;
        const feraLore = gameData.lores.find(lore => lore.lore_id === feraLoreId);
        if (feraLore) {
          freeLoreIds.push(feraLoreId);
        } else {
          const tribalLoreId = `tribe_${character.kinfolkTribe}`;
          const tribalLore = gameData.lores.find(lore => lore.lore_id === tribalLoreId);
          if (tribalLore) {
            freeLoreIds.push(tribalLoreId);
          }
        }
      }

      // Special case for Salubri - both Healer and Warrior get clan_salubri lore
      if (character.subfaction === 'salubri_healer' || character.subfaction === 'salubri_warrior') {
        const salubriLore = gameData.lores.find(lore => lore.lore_id === 'clan_salubri');
        if (salubriLore) {
          freeLoreIds.push('clan_salubri');
        }
      }
      
      // Handle claimed status lore
      if (character.claimedStatus) {
        if (character.claimedStatus === 'fomori') {
          freeLoreIds.push('fomori_lore');
        } else if (character.claimedStatus === 'gorgon') {
          freeLoreIds.push('gorgons_lore');
        }
      }
      
      // Handle specific human subfactions
      if (character.faction === 'human') {
        if (character.subfaction === 'claimed_drone') {
          freeLoreIds.push('drones_lore');
        } else if (character.subfaction === 'claimed_gorgon') {
          freeLoreIds.push('gorgons_lore');
        } else if (character.subfaction === 'claimed_fomori') {
          freeLoreIds.push('fomori_lore');
        } else if (character.subfaction === 'faithful') {
          freeLoreIds.push('messianic_voices');
        } else if (character.subfaction === 'ghoul') {
          // Ghouls get vampire lore for free
          freeLoreIds.push('general_vampire');
          
          // If a clan is selected, also give clan lore for free
          if (character.selectedClan) {
            const clanLoreId = `clan_${character.selectedClan}`;
            const clanLore = gameData.lores.find(lore => lore.lore_id === clanLoreId);
            if (clanLore) {
              freeLoreIds.push(clanLoreId);
            }
          }
        }
      }
    }
    
    // Handle shifter breed/auspice (they get tribal lore from subfaction already)
    // No additional lore needed for breed/auspice as tribal lore covers the culture
    
    // Convert existing lores array and add new free lores, avoiding duplicates
    const existingLores = character.lores || [];
    const existingLoreIds = existingLores.map(lore => lore.lore_id);
    
    // Add only new lores that don't already exist
    const newLores = freeLoreIds
      .filter(loreId => !existingLoreIds.includes(loreId))
      .map(loreId => ({ lore_id: loreId }));
    
    console.log('Final lore assignment:', {
      freeLoreIds,
      existingLoreIds,
      newLores,
      finalLores: [...existingLores, ...newLores]
    });
    
    return {
      ...character,
      lores: [...existingLores, ...newLores]
    };
  };    // Handle subfaction selection with innate trees
  const handleSubfactionChange = (character, subfactionId) => {
    const subfaction = gameData.subfactions.find(sf => sf.subfaction_id === subfactionId);
    if (!subfaction) return character;

    let innateTreeIds = character.innateTreeIds || []; // Preserve existing trees by default
    let freeFirstDotPowers = [];
    let fundamentalPowers = character.fundamentalPowers || []; // Preserve existing fundamental powers
    
    // For Wraiths, Caitiff, and Sorcerers, preserve their manually selected innate trees
    if (character.faction === 'wraith' || 
        (character.faction === 'vampire' && subfactionId === 'caitiff') ||
        (character.faction === 'human' && subfactionId === 'sorcerer')) {
      // Keep existing innate trees, don't override with subfaction trees
      innateTreeIds = character.innateTreeIds || [];
    } else if (subfactionId === 'kinfolk') {
      // Special handling for Gifted Kinfolk: always get homid, can choose one tribal tree
      innateTreeIds = ['homid']; // Always include homid
      // Preserve any previously selected tribal tree
      const existingTribalTree = character.innateTreeIds?.find(treeId => 
        treeId !== 'homid' && gameData.powerTrees.find(tree => tree.tree_id === treeId && tree.faction === 'shifter')
      );
      if (existingTribalTree) {
        innateTreeIds.push(existingTribalTree);
      }
    } else if (subfactionId === 'claimed_drone') {
      // Special handling for Claimed Drone: get all three Weaver trees as innates plus Regeneration 3 and Sense Spirit
      innateTreeIds = ['stasis', 'weaver', 'onesong'];
      // Add Regeneration 3 and Sense Spirit as fundamental powers if not already present
      const baseFundamentalPowers = character.fundamentalPowers || [];
      const hasRegeneration = baseFundamentalPowers.some(power => power.startsWith('Regeneration'));
      const hasSenseSpirit = baseFundamentalPowers.some(power => power.includes('Sense Spirit'));
      
      let newFundamentalPowers = [...baseFundamentalPowers];
      if (!hasRegeneration) {
        newFundamentalPowers.push('Regeneration 3');
      }
      if (!hasSenseSpirit) {
        newFundamentalPowers.push('Sense Spirit');
      }
      fundamentalPowers = newFundamentalPowers;
    } else if (subfactionId === 'claimed_gorgon') {
      // Special handling for Claimed Gorgon: Add Frail and Sense Spirit as fundamental powers
      const baseFundamentalPowers = character.fundamentalPowers || [];
      const hasFrail = baseFundamentalPowers.some(power => power.toLowerCase().includes('frail'));
      const hasSenseSpirit = baseFundamentalPowers.some(power => power.includes('Sense Spirit'));
      
      let newFundamentalPowers = [...baseFundamentalPowers];
      if (!hasFrail) {
        newFundamentalPowers.push('Frail');
      }
      if (!hasSenseSpirit) {
        newFundamentalPowers.push('Sense Spirit');
      }
      fundamentalPowers = newFundamentalPowers;
    } else if (subfactionId === 'claimed_fomori') {
      // Special handling for Claimed Fomori: Add Sense Spirit as fundamental power
      const baseFundamentalPowers = character.fundamentalPowers || [];
      const hasSenseSpirit = baseFundamentalPowers.some(power => power.includes('Sense Spirit'));
      if (!hasSenseSpirit) {
        fundamentalPowers = [...baseFundamentalPowers, 'Sense Spirit'];
      } else {
        fundamentalPowers = baseFundamentalPowers;
      }
    } else if (subfactionId === 'black_spiral_dancer' || subfactionId === 'fallen_fera') {
      // Special handling for Wyrm-corrupted shifters: clear innate trees for fresh selection
      innateTreeIds = [];
    } else if (subfaction.innate_trees && subfaction.innate_trees !== 'custom_selection') {
      // For non-Wraiths, use subfaction trees as before (except custom selection cases)
      innateTreeIds = subfaction.innate_trees.split('|').filter(tree => tree !== 'choice_tribal_gift');
      // For ghouls, add the three innate vampire trees (Celerity, Fortitude, Potence) with one free dot in Potence
      if (subfactionId === 'ghoul') {
        innateTreeIds = ['celerity', 'fortitude', 'potence'];
        freeFirstDotPowers = ['potence'];
        // Auto-assign Potence 1 for free to ghouls
        character.powers = {
          ...character.powers,
          potence: { 1: true }
        };
      }
    } else {
      // No subfaction trees or custom selection, keep existing or set to empty
      innateTreeIds = [];
    }
    
    // Apply subfaction energy type if it differs from the faction default
    const subfactionEnergyType = subfaction.energy_type;
    const factionEnergyType = gameData.factions.find(f => f.faction_id === character.faction)?.energy_type;
    const resolvedEnergyType = (subfactionEnergyType && subfactionEnergyType !== factionEnergyType)
      ? subfactionEnergyType
      : factionEnergyType;

    return {
      ...character,
      subfaction: subfactionId,
      innateTreeIds,
      freeFirstDotPowers,
      fundamentalPowers,
      stats: {
        ...character.stats,
        energyType: resolvedEnergyType || character.stats?.energyType
      }
    };
  };

  // Handle tribal gift selection for Gifted Kinfolk
  const handleKinfolkTribalSelection = (character, tribalTreeId) => {
    let innateTreeIds = ['homid']; // Always include homid
    if (tribalTreeId) {
      innateTreeIds.push(tribalTreeId);
    }
    
    return {
      ...character,
      innateTreeIds
    };
  };

  // Handle shifter breed selection
  const handleBreedSelection = (character, breedId) => {
    const updatedCharacter = { ...character, breed: breedId };
    
    // Update innate trees based on breed, auspice, and tribe
    return isAnanasi2026(updatedCharacter) ? updateAnanasiInnateTrees(updatedCharacter) : isBastet2026(updatedCharacter) ? updateBastetInnateTrees(updatedCharacter) : isGrondr2026(updatedCharacter) ? updateGrondrInnateTrees(updatedCharacter) : updateShifterInnateTreeIds(updatedCharacter);
  };

  // Handle shifter auspice selection
  const handleAuspiceSelection = (character, auspiceId) => {
    const updatedCharacter = { ...character, auspice: auspiceId };
    
    // Update innate trees based on breed, auspice, and tribe
    return isAnanasi2026(updatedCharacter) ? updateAnanasiInnateTrees(updatedCharacter) : isBastet2026(updatedCharacter) ? updateBastetInnateTrees(updatedCharacter) : updateShifterInnateTreeIds(updatedCharacter);
  };

  // Update shifter innate tree IDs based on breed, auspice, and tribal selection
  const updateShifterInnateTreeIds = (character) => {
    const innateTreeIds = [];
    
    // Add breed tree if selected
    if (character.breed) {
      innateTreeIds.push(character.breed);
    }
    
    // Add auspice tree if selected
    if (character.auspice) {
      innateTreeIds.push(character.auspice);
    }
    
    // Add tribal gift if subfaction is selected
    if (character.subfaction) {
      const subfaction = gameData.subfactions.find(sf => sf.subfaction_id === character.subfaction);
      if (subfaction && subfaction.innate_trees) {
        const tribalGift = subfaction.innate_trees.split('|')[0]; // Should be the tribal gift
        if (tribalGift && !innateTreeIds.includes(tribalGift)) {
          innateTreeIds.push(tribalGift);
        }
      }
    }
    
    return { ...character, innateTreeIds };
  };

  // =========================
  // FACTION CHANGE SYSTEM
  // =========================
  
  // Get valid faction changes for a character
  const getValidFactionChanges = (character) => {
    const changes = [];
    
    // Humans can become anything except wraith (wraith is handled separately)
    if (character.faction === 'human') {
      changes.push(
        { id: 'vampire', name: 'Vampire', description: 'Embrace into undeath. Gain 3 free powers from innate disciplines.' },
        { id: 'shifter', name: 'Shifter', description: 'Awaken as a shapeshifter. Gain 3 free power dots + Homid innate.' },
        { id: 'gorgon', name: 'Gorgon', description: 'Transform into a dream entity. Gain first dot of Gorgon tree free.' },
        { id: 'drone', name: 'Claimed Drone', description: 'Become bound to the Pattern Web. Gain access to all Weaver trees.' },
        { id: 'fomori', name: 'Claimed Fomori', description: 'Become possessed by a Bane spirit. Choose your manifestation.' }
      );
    }
    
    // All factions except wraith can become wraith
    if (character.faction !== 'wraith') {
      changes.push({
        id: 'wraith',
        name: 'Wraith',
        description: 'Die and return as a ghost. Choose 3 innate Arcanoi + Shadow Archetype. Gain 3 free powers.'
      });
    }
    
    return changes;
  };

  // Faction change handler with useCallback
  const handleFactionChangeClick = useCallback((change) => {
    console.log('handleFactionChangeClick called with:', change);
    setSelectedFactionChange(change);
    setFactionChangeModal(true);
  }, []);

  // Handle faction change transformation
  const handleFactionChangeTransformation = (character, newFactionId) => {
    console.log('handleFactionChangeTransformation called with:', newFactionId);
    console.log('Available factions:', gameData.factions?.map(f => f.faction_id));
    
    // Store original faction info and create new character object
    const newCharacter = { 
      ...character,
      originalFaction: character.faction,
      originalSubfaction: character.subfaction
    };
    
    // Update basic faction info
    const newFaction = gameData.factions.find(f => f.faction_id === newFactionId);
    
    if (!newFaction) {
      console.error('Faction not found:', newFactionId);
      console.error('Available factions:', gameData.factions);
      return newCharacter; // Return unchanged character if faction not found
    }
    
    console.log('Found faction:', newFaction);
    
    // Preserve current energy amount and max energy (characters can advance max energy)
    const currentEnergy = character.stats.energy;
    const currentMaxEnergy = character.stats.maxEnergy;
    
    // Determine max energy cap for the new faction/subfaction
    let newMaxEnergyCap;
    switch (newFactionId) {
      case 'vampire':
        newMaxEnergyCap = 45;
        break;
      case 'shifter':
        newMaxEnergyCap = 20;
        break;
      case 'wraith':
        newMaxEnergyCap = 20;
        break;
      case 'human':
        // Human subfactions have different caps
        newMaxEnergyCap = 15; // Default for most human subfactions
        break;
      default:
        newMaxEnergyCap = 15; // Safe default
        break;
    }
    
    // Special handling: vampire becoming wraith gets capped at 20
    const finalMaxEnergy = (character.faction === 'vampire' && newFactionId === 'wraith') ? 
                           Math.min(currentMaxEnergy, 20) : 
                           Math.min(currentMaxEnergy, newMaxEnergyCap);
    
    // Base character updates - preserve almost everything except faction-specific changes
    let updatedCharacter = {
      ...newCharacter,
      faction: newFactionId,
      subfaction: '', // Will be set based on new faction
      stats: {
        ...character.stats, // Preserve all current stats including maxEnergy
        energy: Math.min(currentEnergy, finalMaxEnergy), // Cap current energy at new max
        maxEnergy: finalMaxEnergy, // Apply the new max energy cap
        energyType: newFaction.energy_type,
        virtueType: newFaction.virtue_type,
        // Virtue handling: preserve current virtue except for Wraiths who reset to 4
        virtue: newFactionId === 'wraith' ? 4 : character.stats.virtue
      },
      fundamentalPowers: newFaction.fundamental_powers ? 
        newFaction.fundamental_powers.split('|') : [],
      // Preserve existing powers - we'll selectively add faction-specific ones below
      powers: { ...character.powers },
      // Preserve all character progression and purchases
      skills: { ...character.skills },
      merits: { ...character.merits },
      selfNerfs: [...(character.selfNerfs || [])],
      tempFactionChangePowers: 0, // Track free powers to assign
      // Preserve XP tracking and history
      totalXP: character.totalXP,
      xpSpent: character.xpSpent,
      xpHistory: character.xpHistory || [],
      advancementHistory: character.advancementHistory || [],
      lastModified: new Date().toISOString()
    };
    
    // Set faction-specific benefits
    switch (newFactionId) {
      case 'vampire':
        updatedCharacter = {
          ...updatedCharacter,
          subfaction: 'caitiff', // Default to Caitiff for flexibility
          tempFactionChangePowers: 3, // 3 free powers
          innateTreeIds: [] // Vampires don't have innate trees
        };
        break;
        
      case 'shifter':
        updatedCharacter = {
          ...updatedCharacter,
          innateTreeIds: ['homid'], // Force Homid
          tempFactionChangePowers: 3, // 3 free power dots
          breed: 'homid' // Force homid breed
          // Will need to select tribe and auspice
        };
        break;
        
      case 'wraith':
        updatedCharacter = {
          ...updatedCharacter,
          tempFactionChangePowers: 3, // 3 free powers
          innateTreeIds: [] // Wraiths don't have innate trees
          // Will need to select 3 arcanoi and shadow archetype
        };
        break;
        
      case 'gorgon':
        updatedCharacter = {
          ...updatedCharacter,
          subfaction: 'claimed_gorgon',
          innateTreeIds: ['gorgon'],
          powers: {
            ...updatedCharacter.powers,
            gorgon: { 
              ...(updatedCharacter.powers.gorgon || {}),
              1: true 
            }
          },
          fundamentalPowers: [...updatedCharacter.fundamentalPowers, 'Frail']
        };
        break;
        
      case 'drone':
        updatedCharacter = {
          ...updatedCharacter,
          subfaction: 'claimed_drone',
          innateTreeIds: ['stasis', 'weaver', 'onesong'],
          fundamentalPowers: [...updatedCharacter.fundamentalPowers, 'Regeneration 3']
        };
        break;
        
      case 'fomori':
        updatedCharacter = {
          ...updatedCharacter,
          subfaction: 'claimed_fomori'
          // Will need to select fomori tree
        };
        break;
      default:
        // No special faction changes needed for other factions
        break;
    }
    
    // Add faction change to advancement history
    const finalCharacter = {
      ...updatedCharacter,
      advancementHistory: [
        ...(updatedCharacter.advancementHistory || []),
        {
          type: 'faction_change',
          fromFaction: character.faction,
          toFaction: newFactionId,
          timestamp: new Date().toISOString(),
          cost: 0
        }
      ]
    };
    
    return finalCharacter;
  };

  // =========================
  // XP COST CALCULATIONS
  // =========================
  const calculateXPCost = useCallback((character, type, itemId, level = 1) => {
    // Merit cost calculation with progressive costs and first merit free for humans
    if (type === 'merit') {
      if (itemId === 'kinfolk' && character.faction === 'human' && character.subfaction === 'kinfolk') {
        return 0;
      }
      // Delirium is always free for Commoners
      if (itemId === 'delirium' && character.subfaction === 'commoner') {
        return 0;
      }
      
      const merit = gameData.merits.find(m => m.merit_id === itemId);
      if (!merit) return 0;

      // Flat-cost merits are never progressive or free for humans
      // Exception: Delirium is free for Commoners (handled above)
      if (merit.special_notes?.includes('Does not increase cost of future merits')) return 3;

      const currentMeritCount = countProgressiveMerits(character.merits, gameData.merits);

      // For humans, first merit is free; subsequent merits cost 3*slot (3, 6, 9...)
      // For non-humans, all merits cost 3*(slot+1) — 3, 6, 9...
      // Humans: free, 3, 6, 9... → cost = 3 * currentMeritCount (currentMeritCount already includes free slot)
      // Non-humans: 3, 6, 9... → cost = 3 * (currentMeritCount + 1)
      if (character.faction === 'human') {
        if (currentMeritCount === 0) return 0; // first merit is free
        return 3 * currentMeritCount; // 2nd merit=3, 3rd=6, 4th=9...
      }
      return 3 * (currentMeritCount + 1); // 1st merit=3, 2nd=6, 3rd=9...
    }

    // Skill cost calculation
    if (type === 'skill') {
      const costData = gameData.xpCosts.find(x => x.item_type === `skill_level_${level}`);
      return costData ? parseInt(costData.base_cost) : 0;
    }

    // Power cost calculation (innate vs learned)
    if (type === 'power') {
      // Check if this is a power that gets first dot free (like potence for ghouls)
      if (level === 1 && character.freeFirstDotPowers?.includes(itemId)) {
        return 0;
      }
      
      // Determine if power should be treated as innate
      let isInnate = character.innateTreeIds.includes(itemId);
      
      const treeObj = gameData.powerTrees.find(t => t.tree_id === itemId);
      const treeGroup = treeObj?.group;

      // For Claimed: their claimed trees always use innate pricing
      if (character.faction === 'human' && character.subfaction === 'claimed_fomori' && treeGroup === 'claimed_fomori') {
        isInnate = true;
      }
      if (character.faction === 'human' && character.subfaction === 'claimed_drone' && treeGroup === 'claimed_drone') {
        isInnate = true;
      }
      if (character.faction === 'human' && character.subfaction === 'claimed_gorgon' && treeGroup === 'claimed_gorgon') {
        isInnate = true;
      }

      // For Claimed characters: check if this is from their original subfaction
      if (character.originalSubfaction &&
          (character.subfaction === 'claimed_drone' || character.subfaction === 'claimed_fomori' || character.subfaction === 'claimed_gorgon')) {

        if (character.originalSubfaction === 'sorcerer') {
          if (treeGroup === 'sorcerer') {
            isInnate = true;
          } else if (treeGroup === 'fallen_path') {
            // Fallen paths are innate only if selected as innate during creation
            isInnate = character.innateTreeIds.includes(itemId);
          } else if (treeGroup === 'fellowship') {
            isInnate = false;
          }
        } else if (character.originalSubfaction === 'ghoul') {
          const vampireTrees = gameData.powerTrees.filter(tree => tree.faction === 'vampire').map(tree => tree.tree_id);
          if (vampireTrees.includes(itemId)) {
            isInnate = false; // Original ghoul powers remain learned (ghouls don't get innate vampire powers)
          }
        } else if (character.originalSubfaction === 'kinfolk') {
          const shifterTrees = gameData.powerTrees.filter(tree => tree.faction === 'shifter').map(tree => tree.tree_id);
          if (shifterTrees.includes(itemId) && character.innateTreeIds.includes(itemId)) {
            isInnate = true; // Original kinfolk innate trees remain innate
          } else if (shifterTrees.includes(itemId)) {
            isInnate = false; // Original kinfolk non-innate shifter powers remain learned
          }
        } else if (character.originalSubfaction === 'commoner') {
          const talentTrees = ['brash', 'brawny', 'inquisitive', 'sturdy'];
          if (talentTrees.includes(itemId) && character.innateTreeIds.includes(itemId)) {
            isInnate = true; // Original commoner innate talent remains innate
          } else if (talentTrees.includes(itemId)) {
            isInnate = false; // Original commoner non-innate talents remain learned
          }
        }
      }
      
      // For Shifters: all Wyrm gifts use innate pricing (corrupt trees)
      if (character.faction === 'shifter' && 
          ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(itemId)) {
        isInnate = true; // All Wyrm gifts use innate pricing for shifters
      }
      
      // For Wraiths: all Dark Arcanoi use innate pricing (corrupt trees)
      if (character.faction === 'wraith' && 
          ['contaminate', 'hive_mind', 'larceny', 'maleficence', 'tempest_weaving'].includes(itemId)) {
        isInnate = true;
      }

      // Corrupt trees always use innate pricing
      const corruptTree = gameData.powerTrees.find(t => t.tree_id === itemId);
      if (corruptTree?.group === 'dark_thaumaturgy' || corruptTree?.group === 'fallen_path') {
        isInnate = true;
      }
      
      // For Sorcerers: fellowship powers are treated as learned powers, not innate
      if (character.faction === 'human' && character.subfaction === 'sorcerer' && 
          character.fellowship === itemId) {
        isInnate = false; // Fellowship powers always use learned pricing
      }
      
      // For characters with claimed status, their claimed trees are also innate
      if (character.claimedStatus && character.claimedInnateTreeIds && character.claimedInnateTreeIds.includes(itemId)) {
        isInnate = true; // Claimed powers use innate pricing
      }
      
      // For mixed subfaction powers: treat as innate (original supernatural heritage)
      if (character.mixedSubfaction) {
        if (character.mixedSubfaction === 'sorcerer') {
          const sorcererTrees = ['animal', 'body', 'curse', 'healer', 'mind', 'patterns', 'perception', 'protection', 'spirit', 'warrior'];
          if (sorcererTrees.includes(itemId)) {
            isInnate = true; // Mixed sorcerer powers use innate pricing (original heritage)
          }
        }
        if (character.mixedSubfaction === 'ghoul') {
          // Find all vampire power trees
          const vampireTrees = gameData.powerTrees.filter(tree => tree.faction === 'vampire').map(tree => tree.tree_id);
          if (vampireTrees.includes(itemId)) {
            isInnate = true; // Mixed ghoul powers use innate pricing (original heritage)
          }
        }
        if (character.mixedSubfaction === 'kinfolk') {
          // Find all shifter power trees
          const shifterTrees = gameData.powerTrees.filter(tree => tree.faction === 'shifter').map(tree => tree.tree_id);
          if (shifterTrees.includes(itemId)) {
            isInnate = true; // Mixed kinfolk powers use innate pricing (original heritage)
          }
        }
      }
      
      // For Gifted Kinfolk: only their actual innate trees get innate pricing
      // Other shifter powers they can learn use learned pricing (6/9/12 XP)
      // This ensures only their chosen innate trees are cheap, not all shifter powers
      
      const powerType = isInnate ? 'power_innate' : 'power_learned';
      const costData = gameData.xpCosts.find(x => x.item_type === `${powerType}_level_${level}`);
      return costData ? parseInt(costData.base_cost) : 0;
    }

    // Lore cost calculation
    if (type === 'lore') {
      const lore = gameData.lores.find(l => l.lore_id === itemId);
      if (!lore) return 0;
      
      const costData = gameData.xpCosts.find(x => x.item_type === lore.cost_type);
      return costData ? parseInt(costData.base_cost) : 0;
    }

    // Stat costs
    const costData = gameData.xpCosts.find(x => x.item_type === type);
    return costData ? parseInt(costData.base_cost) : 0;
  }, [gameData.merits, gameData.xpCosts, gameData.lores, gameData.powerTrees]);

  // Check for redundant powers (free advancement)
  const isRedundantPower = (character, treeId, level) => {
    const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
    if (!tree) return false;

    const powersAtLevel = tree[`level${level}_powers`]?.split('|') || [];
    
    // Check if character already has all powers at this level from other trees
    return powersAtLevel.every(power => {
      // Search all other power trees the character has
      return Object.entries(character.powers || {}).some(([otherTreeId, levels]) => {
        if (otherTreeId === treeId) return false;
        const otherTree = gameData.powerTrees.find(t => t.tree_id === otherTreeId);
        if (!otherTree) return false;
        
        // Check each level of the other tree
        return [1, 2, 3].some(checkLevel => {
          if (!levels[checkLevel]) return false;
          const otherPowers = otherTree[`level${checkLevel}_powers`]?.split('|') || [];
          return otherPowers.includes(power);
        });
      });
    });
  };

  // Returns 'Living' or 'Unliving' based on faction/subfaction rules
  const getCharacterTrait = (character) => {
    if (!character) return 'Living';
    const { faction, subfaction } = character;
    if (faction === 'vampire' || faction === 'wraith') return 'Unliving';
    if (faction === 'human' && subfaction === 'claimed_gorgon') return 'Unliving';
    return 'Living';
  };

  const getScorchedBy = (character) => {
    if (!character) return [];
    if (isAnanasi2026(character)) return ANANASI_2026.scorches.map(type => `<${type}>`);
    if (isBastet2026(character)) return getBastetScorches(character);
    if (isGrondr2026(character)) return GRONDR_2026.scorches.map(type => `<${type}>`);
    if (isGurahl2026(character)) return GURAHL_2026.scorches.map(type => `<${type}>`);
    if (isCorax2026(character)) return CORAX_2026.scorches.map(type => `<${type}>`);
    if (isRatkin2026(character)) return RATKIN_2026.scorches.map(type => `<${type}>`);
    const { faction, subfaction } = character;
    if (faction === 'shifter') {
      const scorches = ['<Fire>', '<Silver>', '<Wolfsbane>'];
      if (subfaction === 'ceilican') scorches.push('<Iron>');
      else if (subfaction === 'corax') scorches.push('<Gold>');
      else if (subfaction === 'mokole') scorches.push('<Gold>');
      return scorches;
    }
    if (faction === 'vampire') {
      const scorches = ['<Fire>', '<Light>(sunsickness)'];
      if (subfaction === 'baali') scorches.push('<Holy>');
      if (subfaction === 'kiasyd') scorches.push('<Iron>');
      return scorches;
    }
    if (faction === 'wraith') {
      return ['<Dark>', '<Fire>(realm)', '<Blood>(realm)'];
    }
    if (faction === 'human') {
      return ['<Fire>', '<Blood>', '<Dark>'];
    }
    return [];
  };

  const getClanCurse = (subfaction) => {
    const CLAN_CURSES = {
      assamite:        'Drinking blood from a Vampire afflicts you with "Craving: <Target>\'s Blood".',
      baali:           'You are <Holy> Scorched. Holy Water causes 1 Agg damage if consumed. Holy Ground/Symbol causes <Holy> Exposure damage.',
      brujah:          'Cannot resist Frenzy through any means.',
      caitiff:         'Cannot start lower than 10th generation.',
      cappadocian:     'Must wear dead-looking (pale/waxy) makeup on entire face.',
      gangrel:         'Each time you lose Virtue to Frenzy, add a permanent animal feature as a makeup requirement.',
      gargoyle:        'Cannot embrace. You are Oathed to all Tremere. Must wear gray face paint or a stone mask as makeup.',
      giovanni:        'Must wear dead-looking (pale/waxy) makeup on entire face.',
      lamia:           'Have Venomous Bite as a Fundamental Power.',
      lasombra:        'Each time you see your reflection in a mirror, stare at it for 10 seconds.',
      malkavian:       'Must choose at least one Derangement at character creation.',
      nosferatu:       'Have mottled or disfigured skin as a makeup requirement.',
      ravnos:          'When encountering a riddle or puzzle, must engage with it for at least 60 seconds or until solved.',
      salubri_healer:  'Feeding on an unwilling Human causes 1 damage per Health drained. Must wear a third eye on forehead.',
      salubri_warrior: 'Feeding on an unwilling Human causes 1 damage per Health drained. Must wear a third eye on forehead.',
      toreador:        'Each time you see something beautiful, stare at it for 10 seconds.',
      tremere:         'Drinking blood from a Vampire gives "Craving: Diablerize <Target>" unless you spend 1 Willpower.',
      tzimisce:        'Must have a tagged dirt pouch on your person to activate discipline powers. Gain two new dirt tags each Check-In.',
      ventrue:         'Can only feed from a specific group (gender, hair color, religion, etc.) comprising ~half or less of the population.',
      ahrimanes:       'Cannot use Vitae to Oath, nor create or sustain Ghouls (explain this OOG when a player consumes your Vitae).',
      kiasyd:          'You are <Iron> Scorched. Bluish-white skin and pointed ears as makeup requirement. Answer Sense Faction as "Vampire and Fae".',
      laibon:          'Spending Vitae to Regenerate costs 1 extra Vitae per Health regained. Using a discipline costs 1 extra Vitae. The first point of Vitae from Draining is not gained.',
      lhiannan:        'Cannot touch a cross. If a cross is presented to hold you at bay, you must remain at least 10 feet away.',
      senate:          'Suffer Sunsickness in any light except Umbral (blue), firelight (orange), or OOG safety lighting (red).',
    };
    return CLAN_CURSES[subfaction] || null;
  };

  const getEffectiveMaxHealth = useCallback((character) => {
    let max = character.stats?.maxHealth || 0;
    if (character.merits?.healthy) max += 2;
    const hasToughness = gameData.powerTrees?.some(
      t => t.level3_powers?.split('|').includes('Toughness') && character.powers?.[t.tree_id]?.[3]
    );
    if (hasToughness) max += 4;
    const hasHideOfWyrm = gameData.powerTrees?.some(
      t => t.level1_powers?.split('|').includes('Hide of the Wyrm') && character.powers?.[t.tree_id]?.[1]
    );
    if (hasHideOfWyrm) max += 2;
    return max;
  }, [gameData.powerTrees]);

  // Returns true if a character's tree is currently dormant
  const isTreeDormant = useCallback((character, tree) => {
    // Non-human faction change: any tree from a different faction is a residual and is dormant
    if (character.faction !== 'human') {
      return !!tree.faction && tree.faction !== character.faction;
    }
    // Human subfaction dormancy
    const activeSubfaction = character.subfaction;
    // Claimed Drone makes ALL non-drone trees dormant
    if (activeSubfaction === 'claimed_drone') return tree.group !== 'claimed_drone';
    // Claimed Fomori/Gorgon can be simultaneously active with original subfaction
    if (activeSubfaction === 'claimed_fomori' || activeSubfaction === 'claimed_gorgon') return false;
    const characterEnergyType = character.stats?.energyType;
    if (!characterEnergyType) return false;
    const groupEnergyType = {
      clan_innate: 'Vitae', common: 'Vitae', thaumaturgy: 'Vitae', dark_thaumaturgy: 'Vitae',
      auspice: 'Gnosis', breed: 'Gnosis', tribe_gift: 'Gnosis', fera_gift: 'Gnosis', wyrm_gift: 'Gnosis',
      sorcerer: 'Essence', fellowship: 'Essence', fallen_path: 'Essence',
      talent: 'Vitality', bounty: 'Vitality',
      claimed_drone: 'Vitality', claimed_fomori: 'Vitality', claimed_gorgon: 'Vitality',
    };
    const treeEnergyType = groupEnergyType[tree.group];
    if (!treeEnergyType) return false;
    return treeEnergyType !== characterEnergyType;
  }, []);

  // ==============================
  // ADVANCEMENT SYSTEM
  // ==============================
  
  // Get energy cap for a character based on faction/subfaction
  const getEnergyCapForCharacter = (character) => {
    switch (character.faction) {
      case 'vampire':
        return 45;
      case 'shifter':
        return 20;
      case 'wraith':
        return 20;
      case 'human':
        // All human subfactions have 15 energy cap
        return 15;
      default:
        return 15; // Safe default
    }
  };
  
  const canAdvanceAtCheckIn = useCallback((character, type, itemId) => {
    if (type === 'virtue' && isAnanasi2026(character)) return false;
    if (type === 'merit' && !canTakeAnanasiMerit(character, itemId)) return false;
    if (type === 'merit' && !canTakeBastetMerit(character, itemId)) return false;
    if (type === 'merit' && !canTakeGrondrMerit(character, itemId)) return false;
    // For energy, check if we're at the faction-specific cap
    if (type === 'energy') {
      const energyCap = getEnergyCapForCharacter(character);
      return character.stats.maxEnergy < energyCap;
    }
    
    // No advancement limitations for other types - players can advance as much as they want per check-in
    return true;
  }, []);

  // Function to check if a reduction is valid
  const canReduce = (character, type, itemId, level) => {
    switch (type) {
      case 'skill':
        const currentSkillLevel = character.skills[itemId] || 0;
        return currentSkillLevel > 0;
      case 'power':
        return character.powers[itemId] && character.powers[itemId][level];
      case 'merit':
        return character.merits[itemId] && !(itemId === 'kinfolk' && character.faction === 'human' && character.subfaction === 'kinfolk');
      case 'energy':
        return character.stats.energy > 1; // Can't reduce below 1
      case 'willpower':
        return character.stats.willpower > 1; // Can't reduce below 1
      case 'virtue':
        return !isAnanasi2026(character) && character.stats.virtue > 0; // Can't reduce below 0
      case 'lore':
        // Defensive programming: ensure lores is an array
        const loresArray = Array.isArray(character.lores) ? character.lores : 
          character.lores ? Object.keys(character.lores).map(loreId => ({ lore_id: loreId })) : [];
        return loresArray.some(lore => lore.lore_id === itemId);
      default:
        return false;
    }
  };

  // Function to calculate XP refund for reductions
  const calculateReductionRefund = useCallback((character, type, itemId, level) => {
    switch (type) {
      case 'skill':
        const currentSkillLevel = character.skills[itemId] || 0;
        // Refund the cost of the current level
        return calculateXPCost(character, 'skill', itemId, currentSkillLevel);
      case 'power':
        // Refund the cost of this specific power level
        return calculateXPCost(character, 'power', itemId, level);
      case 'merit': {
        const merit = gameData.merits.find(m => m.merit_id === itemId);
        if (itemId === 'kinfolk') {
          const purchaseIndex = lastKinfolkPurchase(character.advancementHistory);
          return purchaseIndex === -1 ? 3 : character.advancementHistory[purchaseIndex].cost;
        }
        // Flat-cost merits refund 3 XP, or 0 if they were free
        if (merit?.special_notes?.includes('Does not increase cost of future merits')) {
          if (itemId === 'delirium' && character.subfaction === 'commoner') return 0;
          return 3;
        }
        const adjustedPurchaseIndex = lastKinfolkAdjustedMeritPurchase(character.advancementHistory);
        if (adjustedPurchaseIndex !== -1) return character.advancementHistory[adjustedPurchaseIndex].cost;
        // Progressive merits: refund = cost of the last slot occupied
        // Compute total progressive merit instances (all non-flat merits) including this one
        const totalProgressiveInstances = Object.entries(character.merits || {}).reduce((total, [mid, qty]) => {
          const md = gameData.merits.find(m => m.merit_id === mid);
          if (mid === 'kinfolk' || !md || md.special_notes?.includes('Does not increase cost of future merits')) return total;
          return total + (md.can_purchase_multiple === 'true' ? qty : 1);
        }, 0);
        if (character.faction === 'human') {
          // Human slot cost: slot 1 = free, slot N = 3*(N-1)
          if (totalProgressiveInstances <= 1) return 0;
          return 3 * (totalProgressiveInstances - 1);
        }
        // Non-human slot cost: slot N = 3*N
        return 3 * totalProgressiveInstances;
      }
      case 'energy':
        return 3; // Standard energy cost
      case 'willpower':
        return 6; // Standard willpower cost
      case 'virtue':
        if (character.freebieWizardComplete === false || (character.checkInCount || 0) === 0) {
          return 2; // During freebies / creation, refund virtue XP
        }
        return 0; // Virtue/Angst changes never refund XP
      case 'lore':
        return calculateXPCost(character, 'lore', itemId);
      default:
        return 0;
    }
  }, [gameData.merits, calculateXPCost]);

  // Count powers at a specific level across all trees
  const countPowersAtLevel = (powers, level) => {
    return Object.values(powers).reduce((count, treeLevels) => {
      return count + (treeLevels[level] ? 1 : 0);
    }, 0);
  };

  // Check if Shifter power selection follows level ratio constraints
  const isValidShifterPowerSelection = (powers) => {
    const level1Count = countPowersAtLevel(powers, 1);
    const level2Count = countPowersAtLevel(powers, 2);
    const level3Count = countPowersAtLevel(powers, 3);
    
    // Level 3 count must not exceed Level 2 count
    // Level 2 count must not exceed Level 1 count
    return level3Count <= level2Count && level2Count <= level1Count;
  };

  // Check if adding a specific power would maintain valid ratios
  const canAddShifterPower = (powers, level) => {
    // Create a test power object to check the ratio
    const testPowers = JSON.parse(JSON.stringify(powers));
    const testTreeId = 'test_tree';
    if (!testPowers[testTreeId]) testPowers[testTreeId] = {};
    testPowers[testTreeId][level] = true;
    
    return isValidShifterPowerSelection(testPowers);
  };

  // Get current power level distribution for display
  const getPowerLevelDistribution = (powers) => {
    return {
      level1: countPowersAtLevel(powers, 1),
      level2: countPowersAtLevel(powers, 2),
      level3: countPowersAtLevel(powers, 3)
    };
  };

  // Check if power can be learned (FIXED for shifters, ghouls, and gifted kinfolk)
  const canLearnPower = (character, treeId, level) => {
    const currentLevels = character.powers[treeId] || {};
    
    // Ghouls learn any vampire power sequentially (like other vampires)
    if (character.subfaction === 'ghoul') {
      // Ghouls learn sequentially like other vampires
      const currentLevel = Math.max(...Object.keys(currentLevels).map(l => parseInt(l)), 0);
      return level === currentLevel + 1;
    }
    
    const isGiftUser = character.faction === 'shifter' || (character.faction === 'human' && character.subfaction === 'kinfolk');
    const giftTree = gameData.powerTrees.find(tree => tree.tree_id === treeId && tree.faction === 'shifter');
    if (isGiftUser && giftTree) {
      if (!canShareShifterTree(character, giftTree)) return false;
      const giftTreeIds = new Set(gameData.powerTrees.filter(tree => tree.faction === 'shifter').map(tree => tree.tree_id));
      const gifts = Object.fromEntries(Object.entries(character.powers || {}).filter(([id]) => giftTreeIds.has(id)));
      return !currentLevels[level] && canAddGiftLevel(gifts, level);
    }
    
    // Others must learn sequentially
    const currentLevel = Math.max(...Object.keys(currentLevels).map(l => parseInt(l)), 0);
    return level === currentLevel + 1;
  };



  // Get available merits for faction
  const getAvailableMerits = (character, isAdvancement = false) => {
    // Only humans can select merits during character creation
    // All factions can select merits during advancement
    if (!isAdvancement && character.checkInCount === 0 && character.faction !== 'human') {
      return [];
    }

    return gameData.merits.filter(merit => {
      if (!canTakeAnanasiMerit(character, merit.merit_id)) return false;
      if (!canTakeBastetMerit(character, merit.merit_id)) return false;
      if (!canTakeGrondrMerit(character, merit.merit_id)) return false;
      // If no restrictions, merit is available to all
      if (!merit.faction_restriction) return true;
      
      const restrictions = merit.faction_restriction.split('|');
      
      // Handle "non-" prefix restrictions
      for (const restriction of restrictions) {
        if (restriction.startsWith('non-')) {
          const excludedFaction = restriction.substring(4); // Remove "non-" prefix
          if (character.faction === excludedFaction) {
            return false; // This faction is excluded
          }
        } else {
          // Normal faction inclusion check
          if (restriction === character.faction || 
              (character.subfaction && restriction === character.subfaction)) {
            return true;
          }
        }
      }
      
      // If we have restrictions but none matched positively, check if any "non-" restrictions apply
      const hasNonRestrictions = restrictions.some(r => r.startsWith('non-'));
      const hasPositiveRestrictions = restrictions.some(r => !r.startsWith('non-'));
      
      // If only "non-" restrictions exist and we haven't been excluded, allow it
      if (hasNonRestrictions && !hasPositiveRestrictions) {
        return true;
      }
      
      // If positive restrictions exist but didn't match, deny
      if (hasPositiveRestrictions) {
        return false;
      }
      
      return true;
    });
  };

  // Returns { met: bool, label: string|null } for merit prerequisites
  const getMeritPrereqStatus = useCallback((character, meritId) => {
    if (meritId !== 'oracle') return { met: true, label: null };

    const hasNonDormantPower = (treeId, level) => {
      if (!character.powers?.[treeId]?.[level]) return false;
      const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
      return tree && !isTreeDormant(character, tree);
    };

    const theurgeTree = gameData.powerTrees.find(t => t.tree_id === 'theurge');
    const hasTheurge = !!(character.innateTreeIds?.includes('theurge') &&
      theurgeTree && !isTreeDormant(character, theurgeTree));
    const hasDementation1 = hasNonDormantPower('dementation', 1);
    const hasFatalism1 = hasNonDormantPower('fatalism', 1);
    const hasGuidance3 = (character.skills?.guidance || 0) >= 3; // Guidance is a skill, never dormant

    const met = hasTheurge || hasDementation1 || hasFatalism1 || hasGuidance3;
    return {
      met,
      label: met ? null : 'Requires: Theurge Auspice, Dementation 1, Fatalism 1, or Guidance 3'
    };
  }, [gameData.powerTrees, isTreeDormant]);

  // Function to get available lore for a character
  const getAvailableLores = (character, isAdvancement = false) => {
    // Return all lore items - no faction restrictions
    return gameData.lores || [];
  };

  // ============================
  // CHARACTER MANAGEMENT
  // ============================
  const handleDeleteCharacter = useCallback(async (characterId) => {
    if (window.confirm('Are you sure you want to delete this character? This cannot be undone.')) {
      try {
        // Find the character in the array to get database ID
        const characterToDelete = characters.find(c => c.id === characterId || c._id === characterId);
        if (characterToDelete && (characterToDelete._id || String(characterToDelete.id).startsWith('api_'))) {
          // Delete from cloud/database
          const dbId = characterToDelete._id || characterToDelete.id.replace('api_', '');
          await charactersAPI.delete(dbId);
          console.log('✅ Character deleted from database:', dbId);
        }
        
        // Remove from local state and persist to localStorage for offline users
        setCharacters(prev => {
          const filtered = prev.filter(c => (c.id !== characterId && c._id !== characterId));
          const savedData = localStorage.getItem('shadowAccordPhase8');
          const data = savedData ? JSON.parse(savedData) : {};
          data.characters = filtered;
          localStorage.setItem('shadowAccordPhase8', JSON.stringify(data));
          return filtered;
        });

        // Navigate away if we deleted the current character
        if (characters[currentCharacterIndex]?.id === characterId || characters[currentCharacterIndex]?._id === characterId) {
          setCurrentCharacterIndex(0);
          setCurrentMode('menu');
        }
        
        console.log('✅ Character deleted successfully');
      } catch (error) {
        console.error('❌ Failed to delete character:', error);
        alert('Failed to delete character. Please try again.');
      }
    }
  }, [characters, currentCharacterIndex, setCharacters]);

  const handleCloneCharacter = useCallback(async (character) => {
    const clone = JSON.parse(JSON.stringify(character));
    delete clone._id;
    clone.id = `local_${Date.now()}`;
    clone.name = `${clone.name || 'Character'} (Copy)`;
    clone.createdAt = new Date().toISOString();
    clone.updatedAt = new Date().toISOString();
    try {
      await cloudCreateCharacter(clone);
      console.log('✅ Character cloned:', clone.name);
    } catch (error) {
      console.error('❌ Clone failed, saving locally:', error);
      setCharacters(prev => [...prev, clone]);
    }
  }, [cloudCreateCharacter, setCharacters]);


  const advanceCharacter = useCallback((character, advancement) => {
    const { type, itemId, level, cost } = advancement;
    
    // Check if can advance
    if (!canAdvanceAtCheckIn(character, type, itemId)) {
      alert('Cannot advance this stat: One dot per check-in limit reached');
      return character;
    }

    // For negative costs (gaining XP), skip the XP check
    if (cost > 0 && character.totalXP < cost) {
      alert('Insufficient XP');
      return character;
    }

    const updatedCharacter = { ...character };
    const newTotalXP = updatedCharacter.totalXP - cost; // This works for both positive and negative costs
    const newXpSpent = cost > 0 ? updatedCharacter.xpSpent + cost : updatedCharacter.xpSpent; // Only count positive costs as "spent"
    const newLastModified = new Date().toISOString();

    // Create base character update object
    let characterUpdate = {
      ...updatedCharacter,
      totalXP: newTotalXP,
      xpSpent: newXpSpent,
      lastModified: newLastModified,
      advancementHistory: [
        ...updatedCharacter.advancementHistory,
        {
          checkIn: character.checkInCount,
          type,
          itemId,
          level,
          cost,
          timestamp: newLastModified,
          redundant: cost === 0,
          ...(type === 'merit' && itemId === 'kinfolk' ? { kinfolkPurchase: true } : {}),
          ...(type === 'merit' && character.merits?.kinfolk &&
            !gameData.merits.find(merit => merit.merit_id === itemId)?.special_notes?.includes('Does not increase cost of future merits')
            ? { kinfolkAdjusted: true } : {})
        }
      ]
    };

    // Record XP spending/gaining in XP history — always for virtue (even 0 XP), otherwise only when cost !== 0
    if (cost !== 0 || type === 'virtue') {
      const xpEntry = {
        timestamp: newLastModified,
        type: cost > 0 ? 'loss' : cost < 0 ? 'gain' : 'neutral',
        amount: Math.abs(cost),
        reason: cost > 0
          ? `Purchased ${type === 'merit' ? gameData.merits.find(m => m.merit_id === itemId)?.merit_name || itemId : itemId}`
          : cost < 0
            ? `Increased ${type === 'virtue' ? 'Angst' : itemId}`
            : `Increased ${character.stats?.virtueType || 'Virtue'} level`,
        previousTotal: character.totalXP,
        newTotal: character.totalXP - cost
      };
      
      characterUpdate = {
        ...characterUpdate,
        xpHistory: [...(characterUpdate.xpHistory || []), xpEntry]
      };
    }

    // Apply advancement
    switch (type) {
      case 'skill':
        characterUpdate = {
          ...characterUpdate,
          skills: {
            ...characterUpdate.skills,
            [itemId]: level
          }
        };
        break;
      case 'power':
        const isRatkinGift = ['ratkin_homid', 'ratkin_rodens', 'ratkin_natus', 'knife_skulker', 'shadow_seer', 'tunnel_runner', 'warrior_ratkin', 'children_of_rat'].includes(itemId);
        const isRatkinOrRatkinKin = characterUpdate.subfaction === 'ratkin' || characterUpdate.originalSubfaction === 'ratkin';
        if (isRatkinGift && characterUpdate.faction === 'shifter' && !isRatkinOrRatkinKin) {
          const hasRatkinMadness = characterUpdate.selfNerfs?.some(nerf => nerf.type === 'derangement' && nerf.source === 'ratkin_madness');
          if (!hasRatkinMadness) {
            const derangementList = ['Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism', 'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion', 'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'];
            const selected = prompt(`Learning a Ratkin gift causes Ratkin Madness. Choose a derangement:\n\n${derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n\nEnter the number 1-12:`);
            const index = parseInt(selected, 10) - 1;
            if (index >= 0 && index < derangementList.length) {
              characterUpdate = {
                ...characterUpdate,
                selfNerfs: [...(characterUpdate.selfNerfs || []), {
                  id: Date.now(),
                  name: `Deranged - ${derangementList[index]}`,
                  description: `Character gained Ratkin Madness after learning a Ratkin gift.`,
                  type: 'derangement',
                  category: 'Deranged',
                  source: 'ratkin_madness'
                }]
              };
            } else {
              alert('A valid derangement is required for learning a Ratkin gift. Advancement cancelled.');
              return character;
            }
          }
        }
        // Check for Dementation tree Malkavian derangement requirement
        if (itemId === 'dementation') {
          const hasMalkavianDerangement = characterUpdate.selfNerfs?.some(nerf => 
            nerf.type === 'derangement' && nerf.source === 'malkavian'
          );
          
          if (!hasMalkavianDerangement) {
            const derangementList = [
              'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
              'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
              'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
            ];
            
            const selectedDerangement = prompt(
              `Learning Dementation requires a Malkavian derangement. Choose one:\n\n` +
              derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n') +
              '\n\nEnter the number (1-12) of your chosen derangement:'
            );
            
            const derangementIndex = parseInt(selectedDerangement) - 1;
            if (derangementIndex >= 0 && derangementIndex < derangementList.length) {
              const chosenDerangement = derangementList[derangementIndex];
              
              // Add the Malkavian derangement
              const newDerangement = {
                id: Date.now(),
                name: `Deranged - ${chosenDerangement}`,
                description: `Character has a Deranged flaw from their connection to Malkavian madness, specifically manifesting as ${chosenDerangement}.`,
                type: 'derangement',
                category: 'Deranged',
                source: 'malkavian'
              };
              
              characterUpdate = {
                ...characterUpdate,
                selfNerfs: [...(characterUpdate.selfNerfs || []), newDerangement]
              };
            } else {
              alert('Invalid selection. Dementation advancement cancelled.');
              return character;
            }
          }
        }
        
        // Check for trees that cause Permatainted
        const permataintedTrees = [
          'death', 'demonology', // Sorcerer trees
          'madness_wyrm', 'strength', 'corruption', // Wyrm gifts  
          'thaumaturgy_path_of_the_defiler', 'thaumaturgy_rego_manes', // Dark Thaumaturgy
          'daimoinon' // Baali vampire tree
        ];
        
        if (permataintedTrees.includes(itemId) && !isGrondrInnateBane(characterUpdate, itemId)) {
          // Check if character is already Permatainted
          const isAlreadyPermatainted = characterUpdate.selfNerfs?.some(nerf => 
            nerf.name === 'Permatainted'
          );
          
          if (!isAlreadyPermatainted) {
            // Add Permatainted flaw
            const permataintedFlaw = {
              id: Date.now(),
              name: 'Permatainted',
              description: `Character has become Permatainted from learning powers from the ${itemId} tree.`,
              type: 'flaw',
              category: 'Permatainted',
              source: itemId
            };
            
            characterUpdate = {
              ...characterUpdate,
              selfNerfs: [...(characterUpdate.selfNerfs || []), permataintedFlaw]
            };
          }
        }
        
        // Check for Wyrm Madness gift derangement requirement
        if (itemId === 'madness_wyrm') {
          // Check if character already has a derangement from madness_wyrm
          const hasWyrmMadnessDerangement = characterUpdate.selfNerfs?.some(nerf => 
            nerf.type === 'derangement' && nerf.source === 'madness_wyrm'
          );
          
          if (!hasWyrmMadnessDerangement) {
            const derangementList = [
              'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
              'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
              'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
            ];
            
            const selectedDerangement = prompt(
              `Learning Madness (Wyrm) gift inflicts additional psychological damage. Choose a derangement:\n\n` +
              derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n') +
              '\n\nEnter the number (1-12) of your chosen derangement:'
            );
            
            const derangementIndex = parseInt(selectedDerangement) - 1;
            if (derangementIndex >= 0 && derangementIndex < derangementList.length) {
              const chosenDerangement = derangementList[derangementIndex];
              
              // Add the Wyrm Madness derangement
              const newDerangement = {
                id: Date.now(),
                name: `Deranged - ${chosenDerangement}`,
                description: `Character has a Deranged flaw from the Madness (Wyrm) gift, manifesting as ${chosenDerangement}.`,
                type: 'derangement',
                category: 'Deranged',
                source: 'madness_wyrm'
              };
              
              characterUpdate = {
                ...characterUpdate,
                selfNerfs: [...(characterUpdate.selfNerfs || []), newDerangement]
              };
            } else {
              alert('Invalid selection. Madness (Wyrm) advancement cancelled.');
              return character;
            }
          }
        }
        
        // Check for wraith shadow control trees that cause conditional Permatainted
        const wraith_shadow_trees = ['contaminate', 'hive_mind', 'maleficence'];
        if (characterUpdate.faction === 'wraith' && wraith_shadow_trees.includes(itemId)) {
          // Check if character is already Permatainted
          const isAlreadyPermatainted = characterUpdate.selfNerfs?.some(nerf => 
            nerf.name === 'Permatainted'
          );
          
          if (!isAlreadyPermatainted) {
            // Add conditional Permatainted flaw for wraiths
            const permataintedFlaw = {
              id: Date.now(),
              name: 'Permatainted',
              description: `Character becomes Permatainted while their Shadow is in control due to learning powers from the ${itemId} tree.`,
              type: 'flaw',
              category: 'Permatainted (Conditional)',
              source: itemId
            };
            
            characterUpdate = {
              ...characterUpdate,
              selfNerfs: [...(characterUpdate.selfNerfs || []), permataintedFlaw]
            };
          }
        }
        
        // Check for Fomori tree mutation requirement
        const fomoriTrees = ['enticer', 'ferectori', 'gorehound', 'toad'];
        if (fomoriTrees.includes(itemId)) {
          const isInnateTree = characterUpdate.innateTreeIds?.includes(itemId) || 
                               characterUpdate.claimedInnateTreeIds?.includes(itemId);
          const isFirstPowerInTree = !characterUpdate.powers[itemId] || Object.keys(characterUpdate.powers[itemId]).length === 0;
          
          // TOAD tree always requires mutation when first learned
          // Other Fomori trees require mutation if not innate
          const needsMutation = (itemId === 'toad' && isFirstPowerInTree) || 
                               (!isInnateTree && isFirstPowerInTree);
          
          if (needsMutation) {
            const mutationPrompt = prompt(
              `Learning from ${itemId === 'toad' ? 'the TOAD tree' : `the ${itemId.charAt(0).toUpperCase() + itemId.slice(1)} tree (non-innate)`} requires a Mutation.\n\n` +
              'Describe your mutation (physical alteration caused by Bane influence):'
            );
            
            if (mutationPrompt && mutationPrompt.trim()) {
              const chosenMutation = mutationPrompt.trim();
              
              // Add the mutation
              const newMutation = {
                id: Date.now(),
                name: 'Mutation',
                description: chosenMutation,
                type: 'mutation',
                category: 'Mutation - Describe your own physical alteration',
                source: itemId === 'toad' ? 'toad_tree' : 'fomori_tree'
              };
              
              characterUpdate = {
                ...characterUpdate,
                selfNerfs: [...(characterUpdate.selfNerfs || []), newMutation]
              };
            } else {
              alert('Mutation description required. Power advancement cancelled.');
              return character;
            }
          }
        }
        
        characterUpdate = {
          ...characterUpdate,
          powers: {
            ...characterUpdate.powers,
            [itemId]: {
              ...(characterUpdate.powers[itemId] || {}),
              [level]: true
            }
          }
        };
        break;
      case 'merit':
        // Handle stackable merits (track quantity)
        const merit = gameData.merits.find(m => m.merit_id === itemId);
        if (merit && merit.can_purchase_multiple === 'true') {
          // For stackable merits, increment the quantity
          characterUpdate = {
            ...characterUpdate,
            merits: {
              ...characterUpdate.merits,
              [itemId]: (characterUpdate.merits[itemId] || 0) + 1
            }
          };
        } else {
          // For non-stackable merits, just mark as owned
          characterUpdate = {
            ...characterUpdate,
            merits: {
              ...characterUpdate.merits,
              [itemId]: true
            }
          };
        }
        if (itemId === 'umbral_affinity') characterUpdate = updateBastetUmbralAffinity(characterUpdate, true);
        break;
      case 'energy':
        characterUpdate = {
          ...characterUpdate,
          stats: {
            ...characterUpdate.stats,
            energy: characterUpdate.stats.energy + 1,
            maxEnergy: characterUpdate.stats.maxEnergy + 1
          }
        };
        break;
      case 'willpower':
        characterUpdate = {
          ...characterUpdate,
          stats: {
            ...characterUpdate.stats,
            willpower: characterUpdate.stats.willpower + 1
          }
        };
        break;
      case 'virtue':
        // Check if virtue is already at maximum
        if (characterUpdate.stats.virtue >= 10) {
          alert('Virtue is already at maximum level (10)');
          return character;
        }
        characterUpdate = {
          ...characterUpdate,
          stats: {
            ...characterUpdate.stats,
            virtue: characterUpdate.stats.virtue + 1
          }
        };
        break;
      case 'lore':
        characterUpdate = {
          ...characterUpdate,
          lores: [
            ...(characterUpdate.lores || []),
            { lore_id: itemId }
          ]
        };
        break;
      default:
        console.warn(`Unknown advancement type: ${type}`);
        break;
    }

    return characterUpdate;
  }, [gameData, canAdvanceAtCheckIn]);

  // Function to reduce/remove character attributes with XP refund
  const reduceCharacter = useCallback((character, reduction) => {
    const { type, itemId, level } = reduction;

    // Validate the reduction is possible
    if (!canReduce(character, type, itemId, level)) {
      alert('Cannot reduce this attribute.');
      return character;
    }

    // Calculate refund amount
    const refund = calculateReductionRefund(character, type, itemId, level);
    
    const newTotalXP = character.totalXP + refund;
    const newXpSpent = character.xpSpent - refund;
    const newLastModified = new Date().toISOString();

    let characterUpdate = {
      ...character,
      totalXP: newTotalXP,
      xpSpent: newXpSpent,
      lastModified: newLastModified
    };

    if (type === 'merit') {
      const merit = gameData.merits.find(entry => entry.merit_id === itemId);
      const adjustedPurchaseIndex = itemId === 'kinfolk'
        ? lastKinfolkPurchase(character.advancementHistory)
        : lastKinfolkAdjustedMeritPurchase(character.advancementHistory);
      if (!merit?.special_notes?.includes('Does not increase cost of future merits') && adjustedPurchaseIndex !== -1) {
        characterUpdate.advancementHistory = character.advancementHistory.map((entry, index) =>
          index === adjustedPurchaseIndex ? { ...entry, refunded: true } : entry
        );
      }
    }

    // Record in XP history — always for virtue (even 0 XP), otherwise only when refund > 0
    if (refund > 0 || type === 'virtue') {
      const xpEntry = {
        timestamp: newLastModified,
        type: refund > 0 ? 'gain' : 'neutral',
        amount: refund,
        reason: type === 'virtue'
          ? `Removed ${character.stats?.virtueType || 'Virtue'} level`
          : `Removed ${type === 'merit' ? gameData.merits.find(m => m.merit_id === itemId)?.merit_name || itemId : itemId}`,
        previousTotal: character.totalXP,
        newTotal: newTotalXP
      };

      characterUpdate = {
        ...characterUpdate,
        xpHistory: [...(characterUpdate.xpHistory || []), xpEntry]
      };
    }

    // Apply reduction
    switch (type) {
      case 'skill':
        if (level === 0) {
          const { [itemId]: removed, ...remainingSkills } = characterUpdate.skills;
          characterUpdate = {
            ...characterUpdate,
            skills: remainingSkills
          };
        } else {
          characterUpdate = {
            ...characterUpdate,
            skills: {
              ...characterUpdate.skills,
              [itemId]: level
            }
          };
        }
        break;
      case 'power':
        const { [level]: removedLevel, ...remainingLevels } = characterUpdate.powers[itemId] || {};
        if (Object.keys(remainingLevels).length === 0) {
          const { [itemId]: removedPower, ...remainingPowers } = characterUpdate.powers;
          characterUpdate = {
            ...characterUpdate,
            powers: remainingPowers
          };
        } else {
          characterUpdate = {
            ...characterUpdate,
            powers: {
              ...characterUpdate.powers,
              [itemId]: remainingLevels
            }
          };
        }
        break;
      case 'merit':
        const merit = gameData.merits.find(m => m.merit_id === itemId);
        if (merit && merit.can_purchase_multiple === 'true') {
          if ((characterUpdate.merits[itemId] || 0) > 1) {
            characterUpdate = {
              ...characterUpdate,
              merits: {
                ...characterUpdate.merits,
                [itemId]: characterUpdate.merits[itemId] - 1
              }
            };
          } else {
            const { [itemId]: removedMerit, ...remainingMerits } = characterUpdate.merits;
            characterUpdate = {
              ...characterUpdate,
              merits: remainingMerits
            };
          }
        } else {
          const { [itemId]: removedMerit, ...remainingMerits } = characterUpdate.merits;
          characterUpdate = {
            ...characterUpdate,
            merits: remainingMerits
          };
        }
        if (itemId === 'umbral_affinity') characterUpdate = updateBastetUmbralAffinity(characterUpdate, false);
        break;
      case 'energy':
        if (characterUpdate.stats.energy > 1) {
          characterUpdate = {
            ...characterUpdate,
            stats: {
              ...characterUpdate.stats,
              energy: characterUpdate.stats.energy - 1,
              maxEnergy: characterUpdate.stats.maxEnergy - 1
            }
          };
        }
        break;
      case 'willpower':
        if (characterUpdate.stats.willpower > 1) {
          characterUpdate = {
            ...characterUpdate,
            stats: {
              ...characterUpdate.stats,
              willpower: characterUpdate.stats.willpower - 1
            }
          };
        }
        break;
      case 'virtue':
        if (characterUpdate.stats.virtue > 0) {
          characterUpdate = {
            ...characterUpdate,
            stats: {
              ...characterUpdate.stats,
              virtue: characterUpdate.stats.virtue - 1
            }
          };
        }
        break;
      case 'lore':
        if (characterUpdate.lores) {
          characterUpdate = {
            ...characterUpdate,
            lores: characterUpdate.lores.filter(lore => lore.lore_id !== itemId)
          };
        }
        break;
      default:
        console.warn(`Unknown reduction type: ${type}`);
        break;
    }

    return characterUpdate;
  }, [gameData, calculateReductionRefund]);

  // ==========================
  // IMPORT/EXPORT SYSTEM
  // ==========================
  const generateCharacterSheet = useCallback((character) => {
    const sheetTrees = powerTreesForRules(gameData.powerTrees, isAnanasi2026(character), isBastet2026(character), isGrondr2026(character));
    const treeName = id => sheetTrees.find(tree => tree.tree_id === id)?.tree_name || formatDisplayText(id);
    return `SHADOW ACCORD CHARACTER SHEET

=== BASIC INFORMATION ===
Name: ${character.name}
Player: ${character.player}
Faction: ${isAnanasi2026(character) ? 'Ananasi [Shifter]' : isBastet2026(character) ? 'Bastet [Shifter]' : isGrondr2026(character) ? 'Grondr [Shifter]' : isGurahl2026(character) ? 'Gurahl [Shifter]' : isRatkin2026(character) ? 'Ratkin [Shifter]' : isCorax2026(character) ? 'Corax [Shifter]' : formatDisplayText(character.faction)}
Subfaction: ${formatDisplayText(character.subfaction)}${character.faction === 'wraith' && character.legion ? `
Legion: ${formatDisplayText(character.legion)}` : ''}${character.faction === 'wraith' && character.guild ? `
Guild: ${formatDisplayText(character.guild)}` : ''}${character.faction === 'wraith' && character.selectedPassions && character.selectedPassions.length > 0 ? `
Passions: ${character.selectedPassions.map(passionId => {
  const passion = gameData.passions.find(p => p.passion_id === passionId);
  return passion ? passion.passion_name : passionId;
}).join(', ')}` : ''}${character.breed ? `
Breed: ${treeName(character.breed)}` : ''}${character.auspice ? `
${isAnanasi2026(character) ? 'Ananasi Faction' : isBastet2026(character) ? 'Pryio' : 'Auspice'}: ${treeName(character.auspice)}` : ''}${isAnanasi2026(character) ? `
Aspect: ${treeName(character.ananasiAspect)}
Purpose: ${ANANASI_2026.purposes[character.ananasiAspect]?.[character.auspice] || ''}
Patron: ${character.patron || ''}` : ''}
Campaign: ${character.campaign || 'None'}
Created: ${new Date(character.created).toLocaleDateString()}

=== STATS ===
${character.stats.energyType || 'Energy'}: ${character.stats.energy}/${character.stats.maxEnergy}
Willpower: ${character.stats.willpower}
${isAnanasi2026(character) ? '' : `Virtue: ${character.stats.virtue}`}${character.faction === 'vampire' && character.generation ? `
Generation: ${character.generation}` : ''}${character.faction === 'shifter' && character.rank ? `
Rank: ${isGrondr2026(character) && character.grondrRankName ? `${character.grondrRankName} (${character.rank})` : character.rank}` : ''}${character.faction === 'vampire' && character.amaranthCount && character.amaranthCount > 0 ? `
Amaranth Count: ${character.amaranthCount}` : ''}${isBastet2026(character) ? `
Scorched: ${getBastetScorches(character).join(', ')}
${getBastetYava(character).map((yava, index) => `Yava ${index + 1}: ${yava.active ? yava.description : 'Averted'}`).join('\n')}${BASTET_2026.tribes[character.subfaction]?.advantage ? `
Advantage: ${BASTET_2026.tribes[character.subfaction].advantage}` : ''}` : ''}
Available XP: ${character.totalXP}
XP Spent: ${character.xpSpent}
Check-ins: ${character.checkInCount}

=== SKILLS ===
${Object.entries(character.skills || {}).map(([skill, level]) => `${skill}: ${level}`).join('\n')}

=== POWERS ===
${Object.entries(character.powers || {}).map(([tree, levels]) => 
  `${tree}: ${Object.keys(levels).join(', ')}`
).join('\n')}

=== MERITS ===
${Object.entries(character.merits || {}).map(([meritId, value]) => {
  const merit = gameData.merits.find(m => m.merit_id === meritId);
  const isStackable = merit?.can_purchase_multiple === 'true';
  const displayText = isStackable && value > 1 ? `${meritId} (x${value})` : meritId;
  return `${displayText}: ${merit?.merit_name || meritId}`;
}).join('\n')}

=== NOTES ===
${character.notes}

Generated by Shadow Accord Character Builder v${currentVersion}
`;
  }, [gameData.merits, gameData.passions, gameData.powerTrees, currentVersion, formatDisplayText]);

  // Test character creation for debugging and troubleshooting
  const createTestCharacter = useCallback(async () => {
    try {
      console.log('🧪 Creating test character for debugging...');
      
      const testCharacter = {
        name: 'Test Character v0.3.8',
        player: 'Debug User',
        faction: 'vampire',
        subfaction: 'brujah',
        level: 1,
        totalXP: 100,
        xpSpent: 50,
        availableXP: 50,
        freebieXP: 27,
        generation: 10,
        amaranthCount: 0,
        stats: {
          health: 6,
          maxHealth: 6,
          willpower: 5,
          energy: 10,
          maxEnergy: 10,
          energyType: 'Blood',
          virtue: 3,
          virtueType: 'Humanity'
        },
        checkInCount: 0,
        skills: {
          archery: 2,
          athletics: 3,
          brawl: 1,
          medicine: 2,
          melee: 3
        },
        powers: {
          'potence': 2,
          'celerity': 1,
          'fortitude': 3
        },
        merits: [
          { meritId: 'ambidextrous', name: 'Ambidextrous', cost: 1 },
          { meritId: 'acute_hearing', name: 'Acute Hearing', cost: 1 }
        ],
        lores: {
          'vampire_lore': 3,
          'sect_lore_brujah': 2
        },
        notes: 'This is a test character created for debugging PDF export and other features.',
        created: new Date().toISOString(),
        id: `test_${Date.now()}`,
        // Required array properties
        innateTreeIds: [],
        fundamentalPowers: [],
        thornOptions: [],
        selectedPassions: [],
        claimedInnateTreeIds: [],
        advancement: [],
        limitations: [],
        derangements: [],
        validationErrors: [],
        buildPlans: [],
        teachingsReceived: [],
        teachingsGiven: [],
        selfNerfs: [],
        sharedWith: [],
        factionChanges: [],
        // Other required properties
        shadowArchetype: '',
        selectedThorn: '',
        mixedSubfaction: null,
        claimedStatus: null,
        selectedFomoriTree: null,
        firstMeritFree: false
      };
      
      // Add to characters array using cloud sync if available
      console.log('🔍 Pre-creation debug info:', {
        hasToken: !!localStorage.getItem('auth_token'),
        isOnline: navigator.onLine,
        platform: typeof window !== 'undefined' && window.Capacitor && window.Capacitor.getPlatform() === 'android' ? 'Android' :
                 typeof window !== 'undefined' && window.electronAPI ? 'Electron' : 'Web'
      });
      
      // Pre-creation diagnostic info
      console.log('🔍 Pre-creation debug info:', {
        hasToken: !!localStorage.getItem('auth_token'),
        isOnline: navigator.onLine,
        platform: typeof window !== 'undefined' && window.Capacitor && window.Capacitor.getPlatform() === 'android' ? 'Android' :
                 typeof window !== 'undefined' && window.electronAPI ? 'Electron' : 'Web',
        functionType: typeof cloudCreateCharacter,
        hasDebugCode: cloudCreateCharacter.toString().includes('🚨🚨🚨 USECHARACTERS')
      });
      
      try {
        console.log('🚀 Calling cloudCreateCharacter with test data...');
        const result = await cloudCreateCharacter(testCharacter);
        console.log('✅ Test character creation result:', {
          success: true,
          resultType: typeof result,
          resultId: result?.id,
          resultName: result?.name
        });
        alert('✅ Test character created successfully! Check console for detailed logs.');
      } catch (cloudError) {
        console.error('❌ Cloud character creation failed:', cloudError);
        
        // Create detailed error message for user
        const errorDetails = {
          message: cloudError.message,
          type: cloudError.name || 'Unknown',
          status: cloudError.response?.status || 'N/A',
          isVersionError: !!cloudError.isVersionError,
          hasResponse: !!cloudError.response
        };
        
        throw new Error(`Character creation failed!\n\nError: ${cloudError.message}\nType: ${errorDetails.type}\nStatus: ${errorDetails.status}\nVersion Error: ${errorDetails.isVersionError}`);
      }
      
    } catch (error) {
      console.error('❌ Error creating test character:', error);
      alert('Error creating test character: ' + error.message);
    }
  }, [cloudCreateCharacter]);

  const exportCharacter = useCallback((character, format = 'json') => {
    const exportPowerTrees = powerTreesForRules(gameData.powerTrees, isAnanasi2026(character), isBastet2026(character), isGrondr2026(character));
    const exportData = {
      character,
      exported: new Date().toISOString(),
      version: currentVersion,
      format: format
    };

    let content, filename, mimeType;

    switch (format) {
      case 'json':
        content = JSON.stringify(exportData, null, 2);
        filename = `${character.name || 'character'}_shadowaccord.json`;
        mimeType = 'application/json';
        break;
      case 'csv':
        const csvHeaders = ['Name', 'Player', 'Faction', 'Subfaction', 'Available XP', 'XP Spent'];
        const csvRow = [
          character.name, character.player, character.faction, 
          character.subfaction, character.totalXP, character.xpSpent
        ];
        content = csvHeaders.join(',') + '\n' + csvRow.join(',');
        filename = `${character.name || 'character'}_shadowaccord.csv`;
        mimeType = 'text/csv';
        break;
      case 'txt':
        content = generateCharacterSheet(character);
        filename = `${character.name || 'character'}_sheet.txt`;
        mimeType = 'text/plain';
        break;
      case 'pdf-debug':
        // Debug PDF export - fills all fields with their names
        (async () => {
          try {
            const templateBytes = await loadPdfFile('character-sheet-template-renamed.pdf');
            const pdfDoc = await PDFDocument.load(templateBytes);
            const form = pdfDoc.getForm();
            const fields = form.getFields();
            
            console.log('Creating debug PDF with all field names...');
            
            // Fill all text fields with their field names for debugging
            fields.forEach(field => {
              const fieldName = field.getName();
              try {
                if (field instanceof PDFTextField) {
                  field.setText(fieldName);
                } else if (field instanceof PDFCheckBox) {
                  // Test specific numbered checkboxes to understand layout
                  if (fieldName === 'Level1-1' || fieldName === 'Level2-1' || fieldName === 'Level3-1') {
                    field.check(); // First skill's dots
                  } else if (fieldName === 'Level1-2' || fieldName === 'Level2-2' || fieldName === 'Level3-2') {
                    field.check(); // Second skill's dots
                  } else if (fieldName === 'Level1-3' || fieldName === 'Level2-3' || fieldName === 'Level3-3') {
                    field.check(); // Third skill's dots
                  }
                }
              } catch (error) {
                console.warn(`Could not fill debug field ${fieldName}:`, error);
              }
            });
            
            const pdfBytes = await pdfDoc.save();
            await downloadFile(pdfBytes, 'debug_field_mapping.pdf', 'application/pdf');
            
            console.log('Debug PDF created! Check which skills line up with which Level checkboxes.');
          } catch (error) {
            console.error('Error creating debug PDF:', error);
            let errorMessage = 'Error generating debug PDF: ';
            
            if (error.message.includes('PDF file not found')) {
              errorMessage += 'PDF template file not found. This may be a build configuration issue.';
            } else if (error.message.includes('Failed to fetch PDF')) {
              errorMessage += 'Could not load PDF template. Check that the template file exists.';
            } else {
              errorMessage += error.message || 'Unknown error occurred.';
            }
            
            errorMessage += '\n\nRunning in: ' + (window.electronAPI?.isElectron ? 'Electron app' : 'Web browser');
            
            alert(errorMessage);
            console.error('Debug PDF Export Error Details:', {
              error: error,
              message: error.message,
              isElectron: window.electronAPI?.isElectron || false,
              templateFile: 'character-sheet-template-renamed.pdf'
            });
          }
        })();
        return;
      case 'pdf':
        // Handle PDF export separately - call it async with timeout
        console.log('🔄 Starting PDF export...');
        (async () => {
          try {
            console.log('📄 PDF export: Starting async processing...');
            console.log('🔍 PDF export: About to create timeout promise...');
            
            // Add timeout for mobile devices - PDF generation can be slow
            const timeoutPromise = new Promise((_, reject) => {
              setTimeout(() => reject(new Error('PDF generation timed out. This may be due to device limitations.')), 30000); // 30 second timeout
            });
            
            console.log('🔍 PDF export: About to create PDF promise...');
            const pdfPromise = (async () => {
              console.log('📂 PDF export: About to call loadPdfFile...');
              
              // For web browsers, test if the file exists first. Skip for Electron/Capacitor.
              const isElectronApp = window.electronAPI?.isElectron && typeof window.electronAPI.loadPdfFile === 'function';
              const isCapacitorApp = typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform();
              
              if (!isElectronApp && !isCapacitorApp) {
                try {
                  console.log('🔍 PDF export: Testing file existence via web fetch...');
                  const testResponse = await fetch('/Shadow accord fixed fillable character sheet 7.24.pdf');
                  console.log('🔍 PDF export: Test fetch response:', testResponse.status, testResponse.statusText);
                  if (!testResponse.ok) {
                    throw new Error(`PDF template not found: ${testResponse.status} ${testResponse.statusText}`);
                  }
                } catch (testError) {
                  console.error('❌ PDF export: File existence test failed:', testError);
                  throw testError;
                }
              } else {
                console.log('🔍 PDF export: Skipping file existence test (Electron/Capacitor detected)');
              }
              
              console.log('📂 PDF export: Loading template file...');
              // Load the template PDF
              const templateBytes = await loadPdfFile('Shadow accord fixed fillable character sheet 7.24.pdf');
              console.log('✅ PDF export: Template loaded successfully, size:', templateBytes.byteLength);
              
              console.log('📋 PDF export: Creating PDF document...');
              // Load the PDF document
              const pdfDoc = await PDFDocument.load(templateBytes);
              const form = pdfDoc.getForm();
              console.log('✅ PDF export: PDF document created, form fields:', form.getFields().length);
            
            // Debug: Log all available field names
            const fieldNames = form.getFields().map(field => field.getName());
            console.log('Available PDF fields:', fieldNames.sort());
            
            // Helper function to safely set form field
            const setFormField = (fieldName, value) => {
              try {
                const field = form.getField(fieldName);
                if (field instanceof PDFTextField) {
                  field.setText(String(value || ''));
                  console.log(`Set text field "${fieldName}" to "${value}"`);
                } else if (field instanceof PDFCheckBox) {
                  if (value) {
                    field.check();
                    console.log(`Checked box "${fieldName}"`);
                  }
                }
              } catch (error) {
                console.warn(`Could not set field ${fieldName}:`, error);
              }
            };

            // Helper function to get skill-granted powers
            const getSkillGrantedPowers = (character) => {
              const skillPowers = [];
              
              // Archery skill powers
              if (character.skills?.archery >= 2) {
                skillPowers.push({ name: 'Root', cost: '1/Day' }); // Pinning Shot
              }
              if (character.skills?.archery >= 3) {
                skillPowers.push({ name: 'Brutal Strike', cost: '1/Day' }); // Overdraw
              }
              
              // Brawl skill powers
              if (character.skills?.brawl >= 3) {
                skillPowers.push({ name: 'Daze', cost: '1/Day' }); // Knockout
              }
              
              // Guidance skill powers
              if (character.skills?.guidance >= 1) {
                skillPowers.push({ name: 'Guidance', cost: '1/Day' }); // Fascination (with Passion)
              }
              
              // Herbalism skill powers
              if (character.skills?.herbalism >= 3) {
                skillPowers.push({ name: 'Resist Poison', cost: '1/Day' }); // Mithridatism
              }
              
              // Holy Water skill powers (Human only)
              if (character.faction === 'human' && character.skills?.holy_water >= 2) {
                skillPowers.push({ name: 'Cleanse', cost: '1/Day' }); // Purify
              }
              if (character.faction === 'human' && character.skills?.holy_water >= 3) {
                skillPowers.push({ name: 'Sanctuary', cost: '1/Day' }); // Sanctify
              }
              
              // Medicine skill powers - only show highest level medicine power
              const medicineLevel = character.skills?.medicine || 0;
              if (medicineLevel >= 3) {
                // Medicine 3: Medicine 6 + all detect powers + Sense Health
                skillPowers.push(
                  { name: 'Medicine 6', cost: 'None' },
                  { name: 'Sense Health', cost: 'None' },
                  { name: 'Detect Dead', cost: 'None' },
                  { name: 'Detect Dying', cost: 'None' },
                  { name: 'Detect Incapacitated', cost: 'None' },
                  { name: 'Detect Condition', cost: 'None' }
                );
              } else if (medicineLevel >= 2) {
                // Medicine 2: Medicine 4 + first aid detect powers + Sense Health
                skillPowers.push(
                  { name: 'Medicine 4', cost: 'None' },
                  { name: 'Sense Health', cost: 'None' },
                  { name: 'Detect Dead', cost: 'None' },
                  { name: 'Detect Dying', cost: 'None' },
                  { name: 'Detect Incapacitated', cost: 'None' }
                );
              } else if (medicineLevel >= 1) {
                // Medicine 1: Medicine 2 + Sense Health
                skillPowers.push(
                  { name: 'Medicine 2', cost: 'None' },
                  { name: 'Sense Health', cost: 'None' }
                );
              }
              
              // Melee skill powers
              if (character.skills?.melee >= 3) {
                skillPowers.push({ name: 'Disarm', cost: '1/Day' }); // Flourish
              }
              
              // Shields skill powers
              if (character.skills?.shields >= 2) {
                skillPowers.push({ name: 'Withstand', cost: '1/Day' }); // Glancing Blow
              }
              if (character.skills?.shields >= 3) {
                skillPowers.push({ name: 'Avoidance', cost: '1/Day' }); // Deflection
              }
              
              return skillPowers;
            };

            // Helper function to get power cost based on power name
            const getPowerCost = (powerName) => {
              // Handle multiple powers (comma-separated)
              const powers = powerName.split(',').map(p => p.trim());
              const costs = powers.map(power => {
                // No Cost Powers (None/Passive)
                const noCostPowers = [
                  'Amaranth', 'Black Ichor', 'Clawed Form', 'Cloak Sight', 'Cognizance', 'Corrupted Powers',
                  'Detect Condition', 'Detect Dead', 'Detect Dying', 'Detect Incapacitated',
                  'Detect Taint', 'Disembodied', 'Draining', 'Endure', 'Escape', 'Expel Corpus',
                  'Fast Healing', 'Fetter Healing', 'Guidance', 'Health Exchange', 'Hellborn Investiture',
                  'Hero\'s Stand', 'Hidden Taint', 'Hide of the Wyrm', 'Leech of Fear', 'Mask of a Thousand Faces',
                  'Medicine', 'Might', 'Move Object', 'Paralyzing Bite', 'Paralyzing Touch', 'Pathos Exchange',
                  'Pathos Investment', 'Pence from Heaven', 'Poison Immunity', 'Portal Walk', 'Powerful Form',
                  'Ranged 2', 'Read Magic', 'Release Spirit', 'Scion of Evil', 'Secret Angst',
                  'Sense Amaranth', 'Sense Angst', 'Sense Desire', 'Sense Emotion', 'Sense Essence',
                  'Sense Fetter', 'Sense Gnosis', 'Sense Health', 'Sense Item', 'Sense Living', 'Sense Mental',
                  'Sense Pathos', 'Sense Rank', 'Sense Shadow', 'Sense Spirit', 'Sense Vitae',
                  'Silver Armor', 'Silver Tongue', 'Smell Fear', 'Step Sideways', 'Taint', 'Telepathy',
                  'Temporary Angst', 'Tentacles', 'Test Faction', 'Test Blood Bond', 'Test Vitae',
                  'Totemic Form', 'Toughness', 'Umbra Drain', 'Umbra Sight', 'Vengeance of Samiel',
                  'Poison Blood', 'Venom Blood', 'Venomous Bite', 'Visions', 'War Form', 'Wither'
                ];
                
                // 1 Energy Cost
                const oneEnergyCost = [
                  'Aggravated 1', 'Aggravated Claws', 'Appear', 'Avert', 'Beast Mind',
                  'Body Wrack', 'Cloak', 'Cloak Gathering', 'Confusion', 'Control Body', 'Control Voice',
                  'Craving', 'Dark Weapon', 'Daze', 'Decay', 'Derange', 'Despair', 'Disable',
                  'Disarm', 'Disquiet', 'Entrancement', 'Exorcism', 'Fabricate Armor', 'Fetter Consumption',
                  'Detect Fetter', 'Fetter Creation', 'Fire 2', 'Fire Weapon', 'Forgetful Mind', 'Gauntlet Walk',
                  'Hallucination', 'Hypnotism', 'Imitate', 'Induce Catharsis', 'Induce Frenzy',
                  'Induce Sin', 'Insight', 'Light Weapon', 'Meditate', 'Mimic', 'Monsters',
                  'Obedience', 'Passion', 'Puppet Control', 'Ranged 4', 'Razor Claws', 'Realm Grasp',
                  'Rend the Lifeweb', 'Reverse Mimic', 'Root', 'Sanctuary', 'Sense Confidence',
                  'Sense Maximum Health', 'Serenity', 'Shadow Coax', 'Shatter',
                  'Silence', 'Silver Claws', 'Snarl', 'Song of Rage', 'Stonehand Punch', 'Subjugate',
                  'Sense Demon', 'Taunt', 'Terror', 'Test Generation', 'True Form', 'Umbra Strike', 'Weaponry', 'Withstand',
                  'Woadling', 'Wounding Lies'
                ];
                
                // 1 Willpower Cost
                const oneWillpowerCost = [
                  'Avoidance', 'Frenzy Control', 'Materialize', 'Resilience', 'Revive'
                ];
                
                // 2 Energy Cost
                const twoEnergyCost = [
                  'Balefire', 'Blood Buff', 'Brittle Bones', 'Brutal Strike', 'Cleanse',
                  'Dreamshape', 'Fire 4', 'Majesty', 'Mass Taunt', 'Paralyze', 'Venom'
                ];
                
                // 3 Energy Cost
                const threeEnergyCost = [
                  'Enhanced Blood Buff'
                ];
                
                // 4 Energy Cost
                const fourEnergyCost = [
                  'Conditioning', 'Hasty Escape', 'Mass Body Wrack', 'Meld'
                ];
                
                // 1 Virtue Cost
                const oneVirtueCost = [
                  'Bestial Frenzy', 'Bestial Healing'
                ];
                
                // Special cases
                if (power === 'Absorb Magic' || power === 'Claws' || power === 'Sense Fae') return 'None';
                if (isBastet2026(character) && (power === '<Fire> Weapon' || power === '<Light> Claws')) return '1 Energy';
                if (power === 'Mass Hallucination') return '3 Energy';
                if (isAnanasi2026(character) && power.startsWith('Meld <')) return '4 Energy';
                if (isAnanasi2026(character) && power.startsWith('Mimic <')) return '1 Energy';
                if (power === 'War Form' || power === 'Step Sideways') {
                  return 'Req. 1+ Energy';
                }
                if (power === 'Weaponry' && /* targeting self */ false) {
                  return 'No Cost'; // Special case: Weaponry costs no Energy if targeting self
                }
                
                // Check power against cost categories
                if (noCostPowers.includes(power)) {
                  return 'None';
                } else if (oneEnergyCost.includes(power)) {
                  return '1 Energy';
                } else if (oneWillpowerCost.includes(power)) {
                  return '1 Willpower';
                } else if (twoEnergyCost.includes(power)) {
                  return '2 Energy';
                } else if (threeEnergyCost.includes(power)) {
                  return '3 Energy';
                } else if (fourEnergyCost.includes(power)) {
                  return '4 Energy';
                } else if (oneVirtueCost.includes(power)) {
                  return isAnanasi2026(character) ? '2 Blood' : '1 Virtue';
                } else {
                  return 'Variable';
                }
              });
              
              // If all powers have the same cost, return that cost
              // Otherwise return the costs joined with commas
              const uniqueCosts = [...new Set(costs)];
              return uniqueCosts.length === 1 ? uniqueCosts[0] : costs.join(', ');
            };

            // Helper function to format subfaction display
            const getSubfactionDisplay = (character) => {
              const subfactions = [];
              if (character.subfaction && character.faction !== 'wraith') subfactions.push(character.subfaction);
              if (character.clan) subfactions.push(character.clan);
              if (character.tribe) subfactions.push(character.tribe);
              if (character.breed) subfactions.push(character.breed);
              if (character.auspice) subfactions.push(character.auspice);
              if (character.legion) subfactions.push(character.legion);
              if (character.guild) subfactions.push(character.guild);
              if (character.fellowship) subfactions.push(character.fellowship);
              if (character.selectedClan) subfactions.push(character.selectedClan);
              if (character.shadowArchetype) subfactions.push(character.shadowArchetype);
              return subfactions.join(', ');
            };

            console.log('Filling PDF with character:', character);
            
            // ===== BASIC CHARACTER INFORMATION =====
            setFormField('Player Name', character.player || '');
            setFormField('Character Name', character.name || '');
            setFormField('FactionRow1', isAnanasi2026(character) ? 'Ananasi [Shifter]' : isBastet2026(character) ? 'Bastet [Shifter]' : isGrondr2026(character) ? 'Grondr [Shifter]' : isGurahl2026(character) ? 'Gurahl [Shifter]' : isRatkin2026(character) ? 'Ratkin [Shifter]' : isCorax2026(character) ? 'Corax [Shifter]' : formatDisplayText(character.faction || ''));
            
            // Fill subfactions (special handling for shifters)
            if (character.faction === 'shifter') {
              // For shifters: Tribe in field 1, Breed in field 2, Auspice in field 3
              const ananasiTreeName = id => exportPowerTrees.find(tree => tree.tree_id === id)?.tree_name || '';
              setFormField('Subfaction1', isAnanasi2026(character) ? `Ananasi / ${ananasiTreeName(character.ananasiAspect)}` : isGrondr2026(character) ? '' : formatDisplayText(character.tribe || character.subfaction || ''));
              setFormField('Subfaction2', isAnanasi2026(character) || isBastet2026(character) || isGrondr2026(character) ? ananasiTreeName(character.breed) : formatDisplayText(character.breed || ''));
              setFormField('Subfaction3', isGrondr2026(character) ? ananasiTreeName(character.grondrBaneTree) : isAnanasi2026(character) || isBastet2026(character) ? ananasiTreeName(character.auspice) : formatDisplayText(character.auspice || ''));
              console.log('Shifter subfactions:', {
                tribe: character.tribe || character.subfaction,
                breed: character.breed,
                auspice: character.auspice
              });
            } else if (character.faction === 'wraith') {
              // For wraiths: Legion in field 1, Guild in field 2, Specter in field 3
              setFormField('Subfaction1', formatDisplayText(character.legion || ''));
              setFormField('Subfaction2', formatDisplayText(character.guild || ''));
              setFormField('Subfaction3', character.stats?.virtue >= 10 ? 'Specter' : '');
            } else {
              // For non-shifters: use existing logic
              const subfactions = getSubfactionDisplay(character).split(', ').filter(s => s.trim());
              console.log('Non-shifter subfactions:', subfactions);
              setFormField('Subfaction1', formatDisplayText(subfactions[0] || ''));
              setFormField('Subfaction2', formatDisplayText(subfactions[1] || ''));
              setFormField('Subfaction3', formatDisplayText(subfactions[2] || ''));
            }
            
            // ===== ADVANTAGES / DISADVANTAGES (flaws and permataint only) =====
            {
              const advDisadvLines = [];

              // Flaws and permataint from selfNerfs
              if (character.selfNerfs?.length > 0) {
                character.selfNerfs.forEach(nerf => {
                  if ((nerf.type === 'flaw' || nerf.type === 'permataint') && nerf.name) {
                    advDisadvLines.push(nerf.name);
                  }
                });
              }

              // Legacy free-text advantages field (fallback)
              if (character.advantages) {
                character.advantages.split('\n').forEach(line => {
                  if (line.trim()) advDisadvLines.push(line.trim());
                });
              }

              advDisadvLines.slice(0, 8).forEach((line, index) => {
                setFormField(`AdvweaknessRow${index + 1}`, line);
              });
            }
            
            setFormField('Patron', character.patron || '');
            // Fill Gen/Rank only for shifters (rank) and vampires (generation)
            let genRankValue = '';
            if (character.faction === 'shifter' && character.rank) {
              genRankValue = isGrondr2026(character) && character.grondrRankName ? `${character.grondrRankName} (${character.rank})` : character.rank;
            } else if (character.faction === 'vampire' && character.generation) {
              genRankValue = String(character.generation);
            }
            setFormField('Gen/Rank', formatDisplayText(genRankValue));
            
            // Fill Passion field based on faction
            if (character.faction === 'wraith' && character.selectedPassions && character.selectedPassions.length > 0) {
              // For wraiths, display selected passions
              const passionNames = character.selectedPassions.map(passionId => {
                const passion = gameData.passions.find(p => p.passion_id === passionId);
                return passion ? passion.passion_name : passionId;
              }).join(', ');
              setFormField('Passion', passionNames);
            } else {
              setFormField('Passion', character.passion || '');
            }
            
            // Fill additional character fields
            setFormField('Personal Sigil', character.sigil || '');
            if (character.faction === 'wraith' && character.shadowArchetype) {
              const shadowName = gameData.shadowArchetypes?.find(a => a.archetype_id === character.shadowArchetype)?.archetype_name || character.shadowArchetype;
              setFormField('Shadow/Deed Name/Sire1', 'Shadow');
              setFormField('Shadow/Deed Name/Sire2', shadowName);
            } else if (character.faction === 'shifter') {
              setFormField('Shadow/Deed Name/Sire1', 'Deedname');
              setFormField('Shadow/Deed Name/Sire2', character.deedname || '');
            } else if (character.faction === 'vampire') {
              setFormField('Shadow/Deed Name/Sire1', 'Sire');
              setFormField('Shadow/Deed Name/Sire2', character.sire || '');
            }
            
            // ===== STATS SECTION =====
            console.log('Character stats:', character.stats);
            setFormField('Health', character.stats?.health ? String(character.stats.health) : '');
            setFormField('Energy Amount', character.stats?.energy ? String(character.stats.energy) : '');
            setFormField('Energy Type', character.stats?.energyType || 'Energy');
            const virtueTypeNames = { vampire: 'Road', shifter: 'Rage', human: 'Humanity', wraith: 'Angst' };
            setFormField('Virtue', isAnanasi2026(character) ? '' : virtueTypeNames[character.faction] || '');
            setFormField('Devoured', character.amaranthCount ? String(character.amaranthCount) : '');

            // Fill Willpower dots (WP1, WP2, etc.)
            if (character.stats?.willpower) {
              console.log(`Filling WP dots 1-${character.stats.willpower}`);
              for (let i = 1; i <= Math.min(character.stats.willpower, 10); i++) {
                setFormField(`WP${i}`, true);
              }
            }

            // Fill Virtue dots (Virtue1, Virtue2, etc.)
            if (character.stats?.virtue) {
              console.log(`Filling Virtue dots 1-${character.stats.virtue}`);
              for (let i = 1; i <= Math.min(character.stats.virtue, 10); i++) {
                setFormField(`Virtue${i}`, true);
              }
            }

            // ===== INNATE POWER TREES SECTION (Fields 1-3) =====
            console.log('=== INNATE TREES SECTION ===');
            console.log('character.innateTreeIds:', character.innateTreeIds);
            
            if (character.innateTreeIds && character.innateTreeIds.length > 0 && gameData.powerTrees) {
              character.innateTreeIds.forEach((treeId, index) => {
                if (index < 3) { // Only first 3 innate trees (fields 1-3)
                  const tree = exportPowerTrees.find(t => t.tree_id === treeId);
                  if (tree) {
                    // Fill tree name in Innates fields 1-3
                    const treeFieldName = `Innates ${index + 1}`;
                    console.log(`Setting innate tree ${index + 1}: ${tree.tree_name} → ${treeFieldName}`);
                    setFormField(treeFieldName, formatDisplayText(tree.tree_name));
                    
                    // Fill power level dots if character has powers in this tree
                    if (character.powers && character.powers[treeId]) {
                      const powers = character.powers[treeId];
                      console.log(`${tree.tree_name} powers:`, powers);
                      
                      // Fill dots only for specific levels that have powers, not all previous levels
                      Object.keys(powers).forEach(level => {
                        const levelNum = parseInt(level);
                        if (levelNum >= 1 && levelNum <= 3 && powers[level]) {
                          const dotFieldName = `Level${levelNum}-${index + 1}`;
                          console.log(`Filling specific dot: ${dotFieldName} for ${tree.tree_name} level ${levelNum}`);
                          setFormField(dotFieldName, true);
                        }
                      });
                    }
                  }
                }
              });
            }

            // ===== LEARNED POWER TREES SECTION (Fields 4-48) =====
            console.log('=== LEARNED TREES SECTION ===');
            
            if (character.powers && gameData.powerTrees) {
              const learnedTrees = Object.keys(character.powers || {}).filter(treeId => 
                !character.innateTreeIds?.includes(treeId)
              );
              
              console.log('Learned trees:', learnedTrees);
              
              // First half: Fill "Learned Powers" fields (1-23) with first 23 learned trees
              learnedTrees.slice(0, 23).forEach((treeId, index) => {
                const tree = exportPowerTrees.find(t => t.tree_id === treeId);
                const learnedFieldIndex = index + 1; // Learned Powers 1-23
                
                if (tree) {
                  // Fill tree name in Learned Powers fields
                  const treeFieldName = `Learned Powers ${learnedFieldIndex}`;
                  const dormantSuffix = isTreeDormant(character, tree) ? ' (Dormant)' : '';
                  console.log(`Setting learned tree (first half) ${learnedFieldIndex}: ${tree.tree_name} → ${treeFieldName}`);
                  setFormField(treeFieldName, formatDisplayText(tree.tree_name) + dormantSuffix);
                  
                  // Fill power level dots for first half (fields 4-26)
                  const dotFieldIndex = learnedFieldIndex + 3; // Fields 4-26
                  if (character.powers && character.powers[treeId]) {
                    const powers = character.powers[treeId];
                    console.log(`${tree.tree_name} powers (first half):`, powers);
                    
                    // Fill dots only for specific levels that have powers
                    Object.keys(powers).forEach(level => {
                      const levelNum = parseInt(level);
                      if (levelNum >= 1 && levelNum <= 3 && powers[level]) {
                        const dotFieldName = `Level${levelNum}-${dotFieldIndex}`;
                        console.log(`Filling specific learned dot (first half): ${dotFieldName} for ${tree.tree_name} level ${levelNum}`);
                        setFormField(dotFieldName, true);
                      }
                    });
                  }
                }
              });
              
              // Second half: Fill Row0-Row21 fields with remaining learned trees (up to 22 more)
              learnedTrees.slice(23, 45).forEach((treeId, index) => {
                const tree = exportPowerTrees.find(t => t.tree_id === treeId);
                if (tree) {
                  const rowFieldName = `Row${index}`;
                  const dormantSuffix = isTreeDormant(character, tree) ? ' (Dormant)' : '';
                  console.log(`Setting learned tree (second half) row ${index}: ${tree.tree_name} → ${rowFieldName}`);
                  setFormField(rowFieldName, formatDisplayText(tree.tree_name) + dormantSuffix);
                  
                  // Fill power level dots for second half (fields 27-48)
                  const dotFieldIndex = index + 27; // Fields 27-48
                  if (character.powers && character.powers[treeId]) {
                    const powers = character.powers[treeId];
                    console.log(`${tree.tree_name} powers (second half):`, powers);
                    
                    // Fill dots only for specific levels that have powers
                    Object.keys(powers).forEach(level => {
                      const levelNum = parseInt(level);
                      if (levelNum >= 1 && levelNum <= 3 && powers[level]) {
                        const dotFieldName = `Level${levelNum}-${dotFieldIndex}`;
                        console.log(`Filling specific learned dot (second half): ${dotFieldName} for ${tree.tree_name} level ${levelNum}`);
                        setFormField(dotFieldName, true);
                      }
                    });
                  }
                }
              });
            }

            // ===== SKILLS SECTION (Fields 49-63) =====
            console.log('=== SKILLS SECTION ===');
            let skillFieldIndex = 1; // Start from SkillsRow1
            
            if (character.skills && gameData.skills) {
              gameData.skills.forEach(skill => {
                const skillLevel = character.skills[skill.skill_id];
                if (skillLevel && skillFieldIndex <= 15) { // SkillsRow1-15 for skills
                  const skillFieldName = `SkillsRow${skillFieldIndex}`;
                  console.log(`Setting skill: ${skill.skill_name} (level ${skillLevel}) → ${skillFieldName}`);
                  
                  // Fill skill name
                  setFormField(skillFieldName, formatDisplayText(skill.skill_name));
                  
                  // Fill skill level dots (fields 49-63 map to Level dots 49-63)
                  const dotFieldIndex = skillFieldIndex + 48; // Fields 49-63
                  for (let dotLevel = 1; dotLevel <= Math.min(skillLevel, 3); dotLevel++) {
                    const dotFieldName = `Level${dotLevel}-${dotFieldIndex}`;
                    console.log(`Filling skill dot: ${dotFieldName} for ${skill.skill_name}`);
                    setFormField(dotFieldName, true);
                  }
                  
                  skillFieldIndex++;
                }
              });
            }

            // ===== CORRUPT POWERS CHECKBOXES (1-45 for learned powers) =====
            console.log('=== CORRUPT POWERS CHECKBOXES ===');
            
            if (character.powers && gameData.powerTrees) {
              const learnedTrees = Object.keys(character.powers || {}).filter(treeId => 
                !character.innateTreeIds?.includes(treeId)
              );
              
              const CORRUPT_GROUPS = new Set(['wyrm_gift', 'dark_arcanos', 'dark_thaumaturgy', 'fallen_path', 'claimed_drone', 'claimed_fomori', 'claimed_gorgon']);

              // Map checkboxes 1-45 to learned powers (fields 4-48)
              learnedTrees.forEach((treeId, index) => {
                const checkboxIndex = index + 1; // Checkboxes 1-45
                if (checkboxIndex <= 45) { // Only use checkboxes 1-45
                  const tree = exportPowerTrees.find(t => t.tree_id === treeId);
                  if (tree) {
                    const isCorrupt = CORRUPT_GROUPS.has(tree.group) && !isGrondrInnateBane(character, tree.tree_id);
                    
                    if (isCorrupt) {
                      const checkboxFieldName = `Check Box${checkboxIndex}`;
                      console.log(`Marking corrupt power checkbox ${checkboxIndex}: ${tree.tree_name} → ${checkboxFieldName}`);
                      setFormField(checkboxFieldName, true);
                    }
                  }
                }
              });
            }

            // Fill detailed powers on page 2
            // Structure: Source/Tree Name 1-33, each tree gets 3 powers (Power 1-105)
            {
              let treeIndex = 1; // Source/Tree Name index (1-33)
              let powerIndex = 1; // Power index (1-105)

              // Fundamental powers go first, always — even if character has no learned trees
              if (character.fundamentalPowers?.length > 0 && gameData.powerTrees) {
                let remainingFundamentals = [...character.fundamentalPowers];
                let isFirstFundRow = true;
                while (remainingFundamentals.length > 0 && treeIndex <= 33) {
                  setFormField(`Source/Tree Name ${treeIndex}`, isFirstFundRow ? 'Fundamentals' : 'Fundamentals (cont.)');
                  let fundPowerCount = 0;
                  const batch = remainingFundamentals.splice(0, 3);
                  for (const power of batch) {
                    if (powerIndex <= 105) {
                      setFormField(`Power ${powerIndex}`, formatDisplayText(power));
                      setFormField(`Cost ${powerIndex}`, getPowerCost(power) || 'None');
                      powerIndex++;
                      fundPowerCount++;
                    }
                  }
                  while (fundPowerCount < 3 && powerIndex <= 105) {
                    setFormField(`Power ${powerIndex}`, '');
                    setFormField(`Cost ${powerIndex}`, '');
                    powerIndex++;
                    fundPowerCount++;
                  }
                  treeIndex++;
                  isFirstFundRow = false;
                }
              }

              if (character.powers && gameData.powerTrees) {
              Object.keys(character.powers || {}).forEach(treeId => {
                const tree = exportPowerTrees.find(t => t.tree_id === treeId);
                if (tree && treeIndex <= 33) {
                  const powers = character.powers[treeId];
                  
                  // Fill tree name in Source/Tree Name field (remove "Gift" from name)
                  const cleanTreeName = tree.tree_name.replace(/\s*Gift\s*/i, '').trim();
                  setFormField(`Source/Tree Name ${treeIndex}`, formatDisplayText(cleanTreeName));
                  console.log(`Setting Source/Tree Name ${treeIndex}: ${cleanTreeName} (original: ${tree.tree_name})`);
                  
                  // Fill exactly 3 powers for this tree (levels 1, 2, 3)
                  for (let level = 1; level <= 3; level++) {
                    if (powerIndex <= 105) { // Don't exceed Power 105
                      let powerName = '';
                      
                      // Check if character has this power level
                      if (powers[level]) {
                        // Get the power names for this level from the tree data
                        const levelPowersString = tree[`level${level}_powers`];
                        if (levelPowersString) {
                          // Split pipe-delimited power names and join them
                          const levelPowers = levelPowersString.split('|').filter(p => p.trim());
                          powerName = levelPowers.join(', '); // Join multiple powers with commas
                        } else {
                          // Fallback: generate power name from tree and level
                          powerName = `${tree.tree_name} ${level}`;
                        }
                      }
                      
                      setFormField(`Power ${powerIndex}`, powerName);
                      
                      // Set power cost based on power name
                      let powerCost = '';
                      if (powerName) {
                        powerCost = getPowerCost(powerName);
                      }
                      setFormField(`Cost ${powerIndex}`, powerCost);
                      
                      console.log(`Setting Power ${powerIndex}: "${powerName}" for ${tree.tree_name} level ${level} (has power: ${!!powers[level]})`);
                      powerIndex++;
                    }
                  }
                  
                  treeIndex++;
                }
              });
              
              // Add skill-granted powers after regular powers, grouped by skill type
              const allSkillPowers = getSkillGrantedPowers(character);
              if (allSkillPowers.length > 0 && treeIndex <= 33) {
                // Group powers by skill type
                const skillGroups = {};
                allSkillPowers.forEach(power => {
                  const powerName = typeof power === 'object' ? power.name : power;
                  const powerCost = typeof power === 'object' ? power.cost : 'Skill';
                  
                  // Determine skill type from power cost or name
                  let skillType = 'Skills';
                  if (powerCost.includes('Archery')) skillType = 'Archery';
                  else if (powerCost.includes('Brawl')) skillType = 'Brawl';
                  else if (powerCost.includes('Guidance')) skillType = 'Guidance';
                  else if (powerCost.includes('Herbalism')) skillType = 'Herbalism';
                  else if (powerCost.includes('Holy Water')) skillType = 'Holy Water';
                  else if (powerName.includes('Medicine') || powerName.includes('Detect') || powerName.includes('Sense Health')) skillType = 'Medicine';
                  else if (powerCost.includes('Melee')) skillType = 'Melee';
                  else if (powerCost.includes('Shields')) skillType = 'Shields';
                  else if (powerCost === '1/Day') {
                    // Fallback: try to determine from character's skills
                    if (character.skills?.archery >= 2 && (powerName === 'Root' || powerName === 'Brutal Strike')) skillType = 'Archery';
                    else if (character.skills?.brawl >= 3 && powerName === 'Daze') skillType = 'Brawl';
                    else if (character.skills?.guidance >= 1 && powerName === 'Guidance') skillType = 'Guidance';
                    else if (character.skills?.herbalism >= 3 && powerName === 'Resist Poison') skillType = 'Herbalism';
                    else if (character.faction === 'human' && character.skills?.holy_water >= 2 && (powerName === 'Cleanse' || powerName === 'Sanctuary')) skillType = 'Holy Water';
                    else if (character.skills?.melee >= 3 && powerName === 'Disarm') skillType = 'Melee';
                    else if (character.skills?.shields >= 2 && (powerName === 'Withstand' || powerName === 'Avoidance')) skillType = 'Shields';
                  }
                  
                  if (!skillGroups[skillType]) {
                    skillGroups[skillType] = [];
                  }
                  skillGroups[skillType].push({ name: powerName, cost: powerCost });
                });
                
                // Add each skill group as a separate "tree"
                Object.keys(skillGroups).forEach(skillType => {
                  if (treeIndex <= 33) {
                    const skillPowers = skillGroups[skillType];
                    setFormField(`Source/Tree Name ${treeIndex}`, skillType);
                    console.log(`Setting Source/Tree Name ${treeIndex}: ${skillType}`);
                    
                    // Add up to 3 powers for this skill type
                    let skillPowerCount = 0;
                    for (let i = 0; i < skillPowers.length && powerIndex <= 105 && skillPowerCount < 3; i++) {
                      const skillPower = skillPowers[i];
                      
                      setFormField(`Power ${powerIndex}`, skillPower.name);
                      setFormField(`Cost ${powerIndex}`, skillPower.cost);
                      
                      console.log(`Setting Power ${powerIndex}: "${skillPower.name}" from ${skillType} (${skillPower.cost})`);
                      powerIndex++;
                      skillPowerCount++;
                    }
                    
                    // Fill remaining slots for this skill "tree" with empty entries
                    while (skillPowerCount < 3 && powerIndex <= 105) {
                      setFormField(`Power ${powerIndex}`, '');
                      setFormField(`Cost ${powerIndex}`, '');
                      powerIndex++;
                      skillPowerCount++;
                    }
                    
                    treeIndex++;
                    
                    // If this skill type has more than 3 powers, add additional trees
                    let remainingPowers = skillPowers.slice(3);
                    while (remainingPowers.length > 0 && treeIndex <= 33) {
                      setFormField(`Source/Tree Name ${treeIndex}`, `${skillType} (cont.)`);
                      console.log(`Setting Source/Tree Name ${treeIndex}: ${skillType} (cont.)`);
                      
                      skillPowerCount = 0;
                      for (let i = 0; i < remainingPowers.length && powerIndex <= 105 && skillPowerCount < 3; i++) {
                        const skillPower = remainingPowers[i];
                        
                        setFormField(`Power ${powerIndex}`, skillPower.name);
                        setFormField(`Cost ${powerIndex}`, skillPower.cost);
                        
                        console.log(`Setting Power ${powerIndex}: "${skillPower.name}" from ${skillType} (${skillPower.cost})`);
                        powerIndex++;
                        skillPowerCount++;
                      }
                      
                      // Fill remaining slots
                      while (skillPowerCount < 3 && powerIndex <= 105) {
                        setFormField(`Power ${powerIndex}`, '');
                        setFormField(`Cost ${powerIndex}`, '');
                        powerIndex++;
                        skillPowerCount++;
                      }
                      
                      remainingPowers = remainingPowers.slice(3);
                      treeIndex++;
                    }
                  }
                });
              }
              } // end if (character.powers && gameData.powerTrees)

              // Add merit-granted abilities as a section in the powers list (only merits with active powers)
              // Power field holds "Name - Desc" (larger); Cost field intentionally left blank (smallest field)
              if (character.merits && gameData.merits) {
                const MERIT_SHORT_DESC = {
                  nimble:               'Avoidance 1/Day',
                  hardy:                'Resilience 1/Day',
                  enhanced_blood_buff:  'Buff 3 Energy',
                  escape_artist:        'Escape 60 sec',
                  hypnotist:            'Hypnotism 60 sec',
                  steel_trap:           'Alert: Forgetful Mind',
                  strong_will:          'Mental 5 min',
                  umbral_affinity:      'Step Sideways 30 sec',
                };
                // Moon Ties: static (always-on) + phase benefit per auspice
                const MOON_TIES_BENEFITS = {
                  ahroun:   { static: 'Augment 1 while Frenzied',    phase: 'Phase: Augment 1' },
                  galliard: { static: 'Sense Rank',                   phase: 'Phase: Mass Song of Rage free' },
                  philodox: { static: 'Meditate on self',             phase: 'Phase: Unresistable Hypno free' },
                  ragabash: { static: 'Reverse Mimic <Gnosis>',       phase: 'Phase: Mass Hallucinate free' },
                  theurge:  { static: '+1 Gnosis: Spirit summons',    phase: 'Phase: Node Gnosis x2' },
                };
                const meritEntries = Object.keys(character.merits || {})
                  .flatMap(meritId => {
                    const merit = gameData.merits.find(m => m.merit_id === meritId);
                    if (!merit) return [];
                    if (meritId === 'moon_ties') {
                      const benefits = MOON_TIES_BENEFITS[character.auspice];
                      if (!benefits) return [];
                      return [
                        { label: `Moon Ties - ${benefits.static}` },
                        { label: benefits.phase },
                      ];
                    }
                    if (!MERIT_SHORT_DESC[meritId]) return [];
                    return [{ label: `${formatDisplayText(merit.merit_name)} - ${MERIT_SHORT_DESC[meritId]}` }];
                  });

                let meritBatchStart = 0;
                let isFirstMeritRow = true;
                while (meritBatchStart < meritEntries.length && treeIndex <= 33) {
                  setFormField(`Source/Tree Name ${treeIndex}`, isFirstMeritRow ? 'Merits' : 'Merits (cont.)');
                  const batch = meritEntries.slice(meritBatchStart, meritBatchStart + 3);
                  let batchCount = 0;
                  for (const { label } of batch) {
                    if (powerIndex <= 105) {
                      setFormField(`Power ${powerIndex}`, label);
                      setFormField(`Cost ${powerIndex}`, '');
                      powerIndex++;
                      batchCount++;
                    }
                  }
                  while (batchCount < 3 && powerIndex <= 105) {
                    setFormField(`Power ${powerIndex}`, '');
                    setFormField(`Cost ${powerIndex}`, '');
                    powerIndex++;
                    batchCount++;
                  }
                  treeIndex++;
                  meritBatchStart += 3;
                  isFirstMeritRow = false;
                }
              }
            } // end powers block

            // Fill merits using correct field names
            if (character.merits && gameData.merits) {
              let meritIndex = 1;
              console.log('Filling merits, character.merits:', character.merits);
              Object.keys(character.merits || {}).forEach(meritId => {
                const merit = gameData.merits.find(m => m.merit_id === meritId);
                if (merit && meritIndex <= 8) {
                  const meritValue = character.merits[meritId];
                  console.log('Processing merit:', merit, 'value:', meritValue);
                  // Ensure merit name is safe to format
                  const meritName = merit.merit_name || merit.name || `Merit ${meritId}`;
                  const meritText = formatDisplayText(meritName);
                  setFormField(`Merit${meritIndex}`, meritText);
                  meritIndex++;
                }
              });
            }

            // Fill lores using correct field names
            if (character.lores && character.lores.length > 0) {
              console.log('Filling lores:', character.lores);
              // Available lore fields: " Lore Row1-7" (with leading space), "Lore Row8-15" (no space)
              const loreFields = [
                ' Lore Row1', ' Lore Row2', ' Lore Row3', ' Lore Row4', ' Lore Row5', ' Lore Row6', ' Lore Row7',
                'Lore Row8', 'Lore Row9', 'Lore Row10', 'Lore Row11', 'Lore Row12', 'Lore Row13', 'Lore Row14', 'Lore Row15'
              ];
              
              character.lores.forEach((lore, index) => {
                if (index < loreFields.length) {
                  const loreField = loreFields[index];
                  // Handle different lore data structures
                  let loreName = '';
                  if (typeof lore === 'string') {
                    loreName = lore;
                  } else if (typeof lore === 'object' && lore !== null) {
                    // Try to get name from the object
                    loreName = lore.name || lore.lore_name || lore.title || '';
                    
                    // If no name found but has lore_id, try to look up from game data
                    if (!loreName && lore.lore_id && gameData.lores) {
                      const loreData = gameData.lores.find(l => l.lore_id === lore.lore_id);
                      loreName = loreData ? (loreData.lore_name || loreData.name || '') : lore.lore_id;
                    }
                    
                    // Fallback to lore_id if still no name
                    if (!loreName && lore.lore_id) {
                      loreName = formatDisplayText(lore.lore_id);
                    }
                  }
                  console.log(`Setting lore field "${loreField}" to "${formatDisplayText(loreName)}" (from:`, lore, ')');
                  setFormField(loreField, formatDisplayText(loreName));
                }
              });
            }

            // Fill notes using correct field names — trait always occupies row 1
            const characterTrait = getCharacterTrait(character);
            const traitLines = characterTrait === 'Unliving'
              ? [`Trait: Unliving`, `Cannot be healed by Medicine.`]
              : [`Trait: Living`];
            const scorches = getScorchedBy(character);
            const scorchLines = scorches.length ? [`Scorched: ${scorches.join(', ')}`] : [];
            const clanCurse = getClanCurse(character.subfaction);
            const curseLines = clanCurse ? [`Clan Curse: ${clanCurse}`] : [];
            const ananasiPurpose = isAnanasi2026(character) ? ANANASI_2026.purposes[character.ananasiAspect]?.[character.auspice] : null;
            const purposeLines = ananasiPurpose ? [`Purpose: ${ananasiPurpose}`] : [];
            const yavaLines = isBastet2026(character) ? getBastetYava(character).map((yava, index) => `Yava ${index + 1}: ${yava.active ? yava.description : 'Averted'}`) : [];
            const bastetAdvantage = isBastet2026(character) && BASTET_2026.tribes[character.subfaction]?.advantage;
            const advantageLines = bastetAdvantage ? [`Advantage: ${bastetAdvantage}`] : [];
            const noteLines = character.notes ? character.notes.split('\n') : [];
            const allNoteLines = [...traitLines, ...scorchLines, ...curseLines, ...purposeLines, ...advantageLines, ...yavaLines, ...noteLines];
            allNoteLines.forEach((line, index) => {
              if (index < 6) { // Attunement  NotesRow1 through Attunement  NotesRow6
                setFormField(`Attunement  NotesRow${index + 1}`, line);
              }
            });

            
            // Generate and download the filled PDF
            console.log('💾 PDF export: Saving PDF document...');
            const pdfBytes = await pdfDoc.save();
            console.log('✅ PDF export: PDF saved, size:', pdfBytes.length);
            
            console.log('📥 PDF export: Starting download...');
            await downloadFile(pdfBytes, `${character.name || 'character'}_shadowaccord_sheet.pdf`, 'application/pdf');
            console.log('🎉 PDF export: Download completed successfully!');
            })();
            
            // Race between PDF generation and timeout
            await Promise.race([pdfPromise, timeoutPromise]);
          } catch (error) {
            console.error('Error exporting to PDF:', error);
            let errorMessage = 'Error generating PDF: ';
            
            if (error.message.includes('PDF file not found')) {
              errorMessage += 'PDF template file not found. This may be a build configuration issue.';
            } else if (error.message.includes('Failed to fetch PDF')) {
              errorMessage += 'Could not load PDF template. Check that the template file exists.';
            } else if (error.message.includes('No PDF header found')) {
              errorMessage += 'Invalid PDF template file.';
            } else {
              errorMessage += error.message || 'Unknown error occurred.';
            }
            
            const isActuallyElectron = window.electronAPI?.isElectron && typeof window.electronAPI.loadPdfFile === 'function';
            errorMessage += '\n\nRunning in: ' + (isActuallyElectron ? 'Electron app' : 'Web browser');
            
            alert(errorMessage);
            console.error('PDF Export Error Details:', {
              error: error,
              message: error.message,
              stack: error.stack,
              isElectron: isActuallyElectron,
              templateFile: 'Shadow accord fixed fillable character sheet 7.24.pdf'
            });
          }
        })();
        return; // Exit early since PDF export is async
      default:
        content = JSON.stringify(exportData, null, 2);
        filename = `${character.name || 'character'}_shadowaccord.json`;
        mimeType = 'application/json';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [generateCharacterSheet, gameData.merits, gameData.powerTrees, gameData.skills, gameData.lores, gameData.passions, gameData.shadowArchetypes, formatDisplayText, currentVersion, isTreeDormant]);

  // =====================
  // AUTO-SAVE SYSTEM (Settings only - characters managed by cloud)
  // =====================
  useEffect(() => {
    if (autoSave) {
      try {
        const savedAt = new Date().toISOString();
        saveSettings(localStorage, { darkMode, accessibility }, savedAt);
        setLastSaved(savedAt);
      } catch (error) {
        console.error('Failed to save settings:', error);
      }
    }
  }, [darkMode, accessibility, autoSave]);

  // Load saved settings on startup (characters are loaded by useCharacters hook)
  useEffect(() => {
    const savedData = localStorage.getItem('shadowAccordPhase8');
    if (savedData) {
      try {
        const data = JSON.parse(savedData);

        if (data.settings) {
          setDarkMode(data.settings.darkMode);
          setAccessibility(data.settings.accessibility);
        }
      } catch (error) {
        console.error('Error loading saved data:', error);
      }
    }
  }, []);

  // =======================
  // UI THEME SYSTEM
  // =======================
  const themeClasses = useMemo(() => {
    const base = darkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900';
    const card = darkMode ? 'bg-gray-800' : 'bg-white';
    const border = darkMode ? 'border-gray-700' : 'border-gray-200';
    const input = darkMode ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-white border-gray-300 text-gray-900';
    const button = darkMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600';
    const danger = darkMode ? 'bg-red-600 hover:bg-red-700' : 'bg-red-500 hover:bg-red-600';
    
    return {
      base: `${base} ${accessibility.largeText ? 'text-lg' : ''} ${accessibility.highContrast ? 'contrast-125' : ''}`,
      card: `${card} ${border} border rounded-lg shadow-lg`,
      input: `${input} border rounded px-3 py-2 w-full`,
      button: `${button} text-white px-4 py-2 rounded font-medium transition-colors`,
      danger: `${danger} text-white px-4 py-2 rounded font-medium transition-colors`,
      text: darkMode ? 'text-gray-300' : 'text-gray-600',
      label: 'block text-sm font-medium mb-1'
    };
  }, [darkMode, accessibility]);    // Filtered and sorted characters
  const filteredAndSortedCharacters = useMemo(() => {
    if (!characters || !Array.isArray(characters)) {
      console.log('🔍 Character filtering: No characters array', { characters: typeof characters, isArray: Array.isArray(characters) });
      return [];
    }
    
    console.log('🔍 Character filtering input:', {
      totalCharacters: characters.length,
      searchQuery,
      filterFaction,
      sortBy,
      characterNames: characters.map(c => c?.name || 'unnamed')
    });
    
    let filtered = characters.filter(char => {
      // Defensive programming - ensure char has required properties
      if (!char || typeof char !== 'object') {
        console.log('🔍 Filtering out invalid character:', char);
        return false;
      }
      
      const matchesSearch = !searchQuery || 
        (char.name && char.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (char.player && char.player.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesFaction = !filterFaction || char.faction === filterFaction;
      
      const shouldInclude = matchesSearch && matchesFaction;
      
      if (!shouldInclude) {
        console.log('🔍 Character filtered out:', {
          name: char.name,
          matchesSearch,
          matchesFaction,
          searchQuery,
          filterFaction,
          charFaction: char.faction
        });
      }
      
      return shouldInclude;
    });

    console.log('🔍 Character filtering result:', {
      inputCount: characters.length,
      filteredCount: filtered.length,
      filteredNames: filtered.map(c => c?.name || 'unnamed')
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name': 
          return (a.name || '').localeCompare(b.name || '');
        case 'faction': 
          return (a.faction || '').localeCompare(b.faction || '');
        case 'xp': 
          return (b.totalXP || 0) - (a.totalXP || 0);
        case 'created': 
          return new Date(b.created || 0) - new Date(a.created || 0);
        case 'modified': 
          return new Date(b.lastModified || 0) - new Date(a.lastModified || 0);
        default: 
          return 0;
      }
    });
  }, [characters, searchQuery, filterFaction, sortBy]);

  // ======================
  // RENDER FUNCTIONS
  // ======================
  
  // Main Menu
  const renderMainMenu = () => (
    <div className={`min-h-screen ${themeClasses.base}`}>
      <div className="w-full max-w-4xl mx-auto px-2 py-4 sm:px-4 sm:py-6">
        {/* Enhanced Header */}
        <div className="text-center mb-4 sm:mb-5">
          <div className="mb-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-red-400">Shadow Accord Character Builder</h1>
          </div>
        </div>

        {/* Enhanced Statistics Dashboard */}
        <div className="grid grid-cols-2 gap-5 mb-5">
          <div className={themeClasses.card + ' p-3 text-center'}>
            <Users className="w-6 h-6 text-blue-400 mx-auto mb-1" />
            <div className="text-xl font-bold">{characters.length}</div>
            <div className="text-sm text-gray-400">Characters</div>
          </div>

          <div className={themeClasses.card + ' p-3 text-center'}>
            <TrendingUp className="w-6 h-6 text-purple-400 mx-auto mb-1" />
            <div className="text-xl font-bold">
              {characters.reduce((sum, char) => sum + char.totalXP, 0)}
            </div>
            <div className="text-sm text-gray-400">Available XP</div>
          </div>
        </div>

        {/* Main Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-5">
          <button
            onClick={() => {
              setNewCharacter(createBlankCharacter());
              setCurrentMode('creation');
              setCreationStep(0);
            }}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <Plus className="w-8 h-8 text-green-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold mb-1">Create Character</h3>
            <p className="text-sm text-gray-400">Start a new Shadow Accord character</p>
          </button>

          <button
            onClick={() => setCurrentMode('management')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
            disabled={characters.length === 0}
          >
            <Users className="w-8 h-8 text-blue-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold mb-1">Manage Characters</h3>
            <p className="text-sm text-gray-400">View and edit characters</p>
          </button>

          <button
            onClick={() => setCurrentMode('power-index')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <Search className="w-8 h-8 text-orange-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold mb-1">Power Index</h3>
            <p className="text-sm text-gray-400">Searchable power database</p>
          </button>

          <button
            onClick={() => setCurrentMode('rules')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <BookOpen className="w-8 h-8 text-yellow-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold mb-1">Rules &amp; Rituals</h3>
            <p className="text-sm text-gray-400">Rulebook and ritual documents</p>
          </button>

          <button
            onClick={() => setCurrentMode('settings')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <Settings className="w-8 h-8 text-gray-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold mb-1">Settings</h3>
            <p className="text-sm text-gray-400">Customize interface options</p>
          </button>

          <button
            onClick={() => setCurrentMode('changelog')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <Book className="w-8 h-8 text-purple-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold mb-1">Changelog</h3>
            <p className="text-sm text-gray-400">View version history</p>
          </button>

          <button
            onClick={() => setCurrentMode('item-wizard')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <span className="text-3xl block text-center mb-2 group-hover:scale-110 transition-transform">🔒</span>
            <h3 className="text-lg font-bold mb-1">Item Wizard</h3>
            <p className="text-sm text-gray-400">2026 draft rules</p>
          </button>

          <button
            onClick={() => setCurrentMode('item-wizard-classic')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <span className="text-3xl block text-center mb-2 group-hover:scale-110 transition-transform">🔒</span>
            <h3 className="text-lg font-bold mb-1">Item Wizard (2025)</h3>
            <p className="text-sm text-gray-400">Current rules</p>
          </button>

          <button
            onClick={() => setCurrentMode('token-wizard')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <span className="text-3xl block text-center mb-2 group-hover:scale-110 transition-transform">🔒</span>
            <h3 className="text-lg font-bold mb-1">Token Rewards</h3>
            <p className="text-sm text-gray-400">Current rules</p>
          </button>

          <button
            onClick={() => setCurrentMode('token-wizard-draft')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <span className="text-3xl block text-center mb-2 group-hover:scale-110 transition-transform">🔒</span>
            <h3 className="text-lg font-bold mb-1">Token Rewards (2026)</h3>
            <p className="text-sm text-gray-400">2026 draft rules</p>
          </button>

          <button
            onClick={() => setCurrentMode('npc-creator')}
            className={`${themeClasses.card} p-5 hover:shadow-lg transition-all group cursor-pointer`}
          >
            <span className="text-3xl block text-center mb-2 group-hover:scale-110 transition-transform">👤</span>
            <h3 className="text-lg font-bold mb-1">NPC Creator</h3>
            <p className="text-sm text-gray-400">Build NPC reference cards</p>
          </button>

        </div>

        {/* Quick Actions */}
        <div className={themeClasses.card + ' p-5'}>
          <h3 className="text-xl font-bold mb-2">Quick Actions</h3>
          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-5">
            <button
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.json';
                input.onchange = (e) => importCharacter(e.target.files[0]);
                input.click();
              }}
              className={themeClasses.card + ' p-3 text-center hover:shadow-lg transition-all'}
            >
              <Upload className="w-6 h-6 text-blue-400 mx-auto mb-1" />
              <div className="text-lg font-bold">Import</div>
              <div className="text-sm text-gray-400">Load character</div>
            </button>

            <button
              onClick={() => {
                if (characters.length > 0) {
                  const exportData = {
                    characters,
                    exported: new Date().toISOString(),
                    version: currentVersion
                  };
                  const blob = new Blob([JSON.stringify(exportData, null, 2)], 
                    { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'shadow_accord_backup.json';
                  a.click();
                  URL.revokeObjectURL(url);
                }
              }}
              className={themeClasses.card + ' p-3 text-center hover:shadow-lg transition-all'}
              disabled={characters.length === 0}
            >
              <Archive className="w-6 h-6 text-green-400 mx-auto mb-1" />
              <div className="text-lg font-bold">Backup</div>
              <div className="text-sm text-gray-400">Save all characters</div>
            </button>
          </div>

          {/* Auto-save Status */}
          {lastSaved && (
            <div className="text-center mt-3">
              <p className={`text-sm ${themeClasses.text}`}>
                Last saved: {new Date(lastSaved).toLocaleString()}
                {autoSave && <span className="text-green-400 ml-2">● Auto-save enabled</span>}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Character Creation
  const renderCharacterCreation = () => {
    console.log('renderCharacterCreation called');
    console.log('newCharacter:', newCharacter);
    console.log('factionChangeCreationMode:', factionChangeCreationMode);
    
    if (!newCharacter) {
      console.log('No newCharacter, returning null');
      return null;
    }

    const renderCreationStep = () => {
      switch (creationStep) {
        case 0: // Basic Info & Faction
          return (
            <div className="space-y-4">
              <h3 className="text-xl font-bold mb-2">Basic Information</h3>
              
              <div className="grid md:grid-cols-2 gap-2">
                <div>
                  <label className="text-sm font-medium mb-1">Character Name</label>
                  <input
                    type="text"
                    value={newCharacter.name}
                    onChange={(e) => setNewCharacter({...newCharacter, name: e.target.value})}
                    className={themeClasses.input + " py-1.5"}
                    placeholder="Enter character name"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-1">Player Name</label>
                  <input
                    type="text"
                    value={newCharacter.player}
                    onChange={(e) => setNewCharacter({...newCharacter, player: e.target.value})}
                    className={themeClasses.input + " py-1.5"}
                    placeholder="Enter your name"
                  />
                </div>

                {newCharacter.faction === 'vampire' && (
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium mb-1">Sire</label>
                    <input
                      type="text"
                      value={newCharacter.sire || ''}
                      onChange={(e) => setNewCharacter({...newCharacter, sire: e.target.value})}
                      className={themeClasses.input + " py-1.5"}
                      placeholder="Enter your sire's name"
                    />
                  </div>
                )}

                {newCharacter.faction === 'shifter' && (
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium mb-1">Deed Name</label>
                    <input
                      type="text"
                      value={newCharacter.deedname || ''}
                      onChange={(e) => setNewCharacter({...newCharacter, deedname: e.target.value})}
                      className={themeClasses.input + " py-1.5"}
                      placeholder="Enter your deed name"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-medium mb-1">Select Faction</label>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-2">
                  {gameData.factions.map(faction => (
                    <button
                      key={faction.faction_id}
                      onClick={() => {
                        if (!factionChangeCreationMode && (isAnanasi2026(newCharacter) || isBastet2026(newCharacter) || isGrondr2026(newCharacter)) && Object.keys(newCharacter.powers || {}).length > 0 &&
                            !window.confirm('Changing faction clears the selected starting gifts. Continue?')) return;
                        let baseCharacter = !factionChangeCreationMode && newCharacter.faction === 'human' && faction.faction_id !== 'human'
                          ? applyGiftedKinfolkGrant(newCharacter, '', gameData.merits)
                          : newCharacter;
                        if (!factionChangeCreationMode && isAnanasi2026(baseCharacter)) {
                          baseCharacter = leaveAnanasi2026Creation(baseCharacter);
                        }
                        if (!factionChangeCreationMode && isBastet2026(baseCharacter)) {
                          baseCharacter = leaveBastet2026Creation(baseCharacter);
                        }
                        if (!factionChangeCreationMode && isGrondr2026(baseCharacter)) {
                          baseCharacter = leaveGrondr2026Creation(baseCharacter);
                        }
                        if (!factionChangeCreationMode && isGurahl2026(baseCharacter)) {
                          baseCharacter = leaveGurahl2026Creation(baseCharacter);
                        }
                        if (!factionChangeCreationMode && isRatkin2026(baseCharacter)) {
                          baseCharacter = leaveRatkin2026Creation(baseCharacter);
                        }
                        if (!factionChangeCreationMode && isCorax2026(baseCharacter)) {
                          baseCharacter = leaveCorax2026Creation(baseCharacter);
                        }
                        if (!factionChangeCreationMode && newCharacter.faction === 'shifter') {
                          baseCharacter = applyGarouTribeFundamentals(baseCharacter, '');
                        }
                        const updated = handleFactionChange(baseCharacter, faction.faction_id);
                        setNewCharacter({ ...updated, selectedChangingBreed: '' });
                      }}
                      className={`p-3 rounded-lg border transition-all ${
                        newCharacter.faction === faction.faction_id
                          ? 'border-blue-500 bg-blue-500 bg-opacity-10'
                          : 'border-gray-600 hover:border-gray-400'
                      }`}
                    >
                      <h4 className="font-bold text-xl capitalize mb-2">{faction.faction_name}</h4>
                      <p className="text-base mt-1">{faction.energy_type}</p>
                      <p className="text-sm mt-1 text-gray-400">Base {faction.virtue_type}: {faction.base_virtue}</p>
                    </button>
                  ))}
                </div>
              </div>

              {newCharacter.faction && (
                <div className={`${themeClasses.card} p-3 mt-3`}>
                  <h4 className="font-bold text-xl mb-2">Faction Details</h4>
                  <div className="grid md:grid-cols-2 gap-2 text-base">
                    <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">Health:</span>
                      <span className="float-right font-medium">{newCharacter.stats.health}</span>
                    </div>
                    <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">Willpower:</span>
                      <span className="float-right font-medium">{newCharacter.stats.willpower}</span>
                    </div>
                    <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">{newCharacter.stats.energyType}:</span>
                      <span className="float-right font-medium">{newCharacter.stats.energy}</span>
                    </div>
                    {!isAnanasi2026(newCharacter) && <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">{newCharacter.stats.virtueType}:</span>
                      <span className="float-right font-medium">{newCharacter.stats.virtue}</span>
                    </div>}
                  </div>
                  {newCharacter.fundamentalPowers.length > 0 && (
                    <div className="mt-3 p-3 border-t border-gray-700">
                      <p className="text-lg font-semibold mb-2 text-purple-400">Fundamental Powers:</p>
                      <div className="flex flex-wrap gap-2">
                        {newCharacter.fundamentalPowers.map(power => (
                          <span key={power} className="px-3 py-1 bg-purple-600 bg-opacity-20 rounded text-base">
                            {power}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );

        case 1: // Subfaction Selection
          const choosingChangingBreed = newCharacter.faction === 'shifter' && !factionChangeCreationMode;
          const changingBreed = SHIFTER_CHANGING_BREEDS.find(group => group.id === newCharacter.selectedChangingBreed);
          if (choosingChangingBreed && !changingBreed) {
            return (
              <div className="space-y-4">
                <h3 className="text-2xl font-bold mb-2">Choose Changing Breed</h3>
                <div className="grid md:grid-cols-2 gap-2">
                  {SHIFTER_CHANGING_BREEDS.map(group => (
                    <button key={group.id} disabled={group.unavailable}
                      onClick={() => {
                        const previousGroup = changingBreedForSubfaction(newCharacter.subfaction);
                        const switching = previousGroup && previousGroup !== group.id;
                        const hasBreedFlaws = (newCharacter.selfNerfs || []).some(nerf => ['natus', 'black_spiral_dancer', 'fallen_fera'].includes(nerf.source));
                        if (switching && (Object.keys(newCharacter.powers || {}).length > 0 || hasBreedFlaws) &&
                            !window.confirm('Changing breed clears selected starting gifts and breed-specific flaws. Continue?')) return;
                        let updated = newCharacter;
                        if (switching) {
                          updated = leaveAnanasi2026Creation(updated);
                          updated = leaveBastet2026Creation(updated);
                          updated = leaveGrondr2026Creation(updated);
                          updated = leaveGurahl2026Creation(updated);
                          updated = leaveRatkin2026Creation(updated);
                          updated = leaveCorax2026Creation(updated);
                          updated = leaveFallenFera2026Creation(updated);
                          updated = applyGarouTribeFundamentals(updated, '');
                          updated = {
                            ...handleFactionChange(updated, 'shifter'),
                            breed: '', auspice: '', rank: '', innateTreeIds: [], powers: {},
                            selfNerfs: (updated.selfNerfs || []).filter(nerf => !['natus', 'black_spiral_dancer', 'fallen_fera'].includes(nerf.source)),
                          };
                        }
                        if (group.id === 'ananasi') {
                          updated = beginAnanasi2026Creation(updated);
                        } else if (group.id === 'grondr') {
                          updated = beginGrondr2026Creation(updated);
                        } else if (group.id === 'gurahl') {
                          updated = beginGurahl2026Creation(updated);
                        } else if (group.id === 'ratkin') {
                          updated = beginRatkin2026Creation(updated);
                        } else if (group.id === 'corax') {
                          updated = beginCorax2026Creation(updated);
                        } else if (group.id === 'fallen_fera') {
                          updated = beginFallenFera2026Creation(updated);
                        } else if (group.direct && (switching || !previousGroup)) {
                          updated = handleSubfactionChange(updated, group.subfactions[0]);
                        }
                        setNewCharacter({ ...updated, selectedChangingBreed: group.id });
                        scrollToTop();
                      }}
                      className="p-3 rounded-lg border-2 border-gray-600 text-left hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed">
                      <span className="font-bold text-lg">{group.name}</span>
                      {group.legacy && <span className="block text-sm text-yellow-400">Legacy rules</span>}
                      {group.unavailable && <span className="block text-sm text-gray-400">2026 rules unavailable</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          }
          const availableSubfactions = gameData.subfactions.filter(
            sf => sf.faction_id === newCharacter.faction && (!ST_ONLY_SUBFACTIONS.has(sf.subfaction_id) ||
              (!factionChangeCreationMode && newCharacter.faction === 'shifter' && ['khan', 'simba'].includes(sf.subfaction_id))) &&
              (!choosingChangingBreed || changingBreed.subfactions.includes(sf.subfaction_id))
          );
          if (choosingChangingBreed) availableSubfactions.sort((first, second) => first.subfaction_name.localeCompare(second.subfaction_name));
          
          // For wraiths, separate legions and guilds
          const availableLegions = newCharacter.faction === 'wraith' 
            ? availableSubfactions.filter(sf => sf.type === 'legion')
            : [];
          const availableGuilds = newCharacter.faction === 'wraith'
            ? availableSubfactions.filter(sf => sf.type === 'guild')
            : [];
          
          return (
            <div className="space-y-6">
              {newCharacter.faction === 'wraith' ? (
                <div>
                  <h3 className="text-2xl font-bold mb-2">Choose Legion</h3>
                </div>
              ) : (
                <h3 className="text-2xl font-bold mb-2">Choose Subfaction</h3>
              )}
              {choosingChangingBreed && <p className="text-sm text-gray-400">Changing Breed: {changingBreed.name}{changingBreed.legacy ? ' (legacy rules)' : ''}</p>}
              
              {/* Legion Selection for Wraiths */}
              {newCharacter.faction === 'wraith' && availableLegions.length > 0 && (
                <div className="grid md:grid-cols-2 gap-2">
                  {availableLegions.map(legion => (
                  <button
                    key={legion.subfaction_id}
                    onClick={() => {
                      setNewCharacter({
                        ...newCharacter,
                        legion: legion.subfaction_id
                      });
                    }}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      newCharacter.legion === legion.subfaction_id
                        ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                  >
                    <h4 className="font-bold text-xl capitalize mb-2">{legion.subfaction_name}</h4>
                    {legion.restrictions && (
                      <p className="text-sm text-yellow-400 mb-2">{legion.restrictions}</p>
                    )}
                    {legion.dormancy_rules && (
                      <p className="text-sm text-red-400 mb-2">Dormancy: {legion.dormancy_rules}</p>
                    )}
                  </button>
                ))}
                </div>
              )}
              
              {/* Guild Selection for Wraiths */}
              {newCharacter.faction === 'wraith' && (
                <div>
                  <h3 className="text-2xl font-bold mb-2">Choose Guild</h3>
                  <p className="text-gray-400 mb-3">Select a guild that represents your character's professional specialization in the underworld.</p>
                  <div className="grid md:grid-cols-2 gap-2">
                    {availableGuilds.map(guild => (
                    <button
                      key={guild.subfaction_id}
                      onClick={() => {
                        setNewCharacter({
                          ...newCharacter,
                          guild: guild.subfaction_id
                        });
                      }}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        newCharacter.guild === guild.subfaction_id
                          ? 'border-purple-500 bg-purple-500 bg-opacity-20'
                          : 'border-gray-600 hover:border-gray-400'
                      }`}
                    >
                      <h4 className="font-bold text-xl capitalize mb-2">{guild.subfaction_name}</h4>
                      {guild.restrictions && (
                        <p className="text-sm text-yellow-400 mb-2">{guild.restrictions}</p>
                      )}
                      {guild.dormancy_rules && (
                        <p className="text-sm text-red-400 mb-2">Dormancy: {guild.dormancy_rules}</p>
                      )}
                    </button>
                  ))}
                  </div>
                </div>
              )}
              
              {/* Non-Wraith Subfaction Selection */}
              {newCharacter.faction !== 'wraith' && availableSubfactions.length > 0 && (!choosingChangingBreed || !changingBreed.direct) && (
                <div className="grid md:grid-cols-2 gap-2">
                  {availableSubfactions.map(subfaction => (
                  <button
                    key={subfaction.subfaction_id}
                    onClick={() => {
                      const selectingShifter = !factionChangeCreationMode && newCharacter.faction === 'shifter';
                      const targetAnanasi = selectingShifter && subfaction.subfaction_id === 'ananasi';
                      const targetBastet = selectingShifter && !!BASTET_2026.tribes[subfaction.subfaction_id];
                      const switchingBuild = selectingShifter && (
                        isAnanasi2026(newCharacter) !== targetAnanasi || isBastet2026(newCharacter) !== targetBastet ||
                        (isBastet2026(newCharacter) && targetBastet && newCharacter.subfaction !== subfaction.subfaction_id)
                      );
                      if (switchingBuild && Object.keys(newCharacter.powers || {}).length > 0 &&
                          !window.confirm('Changing this selection clears the selected starting gifts. Continue?')) return;
                      let baseCharacter = newCharacter;
                      if (isAnanasi2026(baseCharacter) && !targetAnanasi) baseCharacter = leaveAnanasi2026Creation(baseCharacter);
                      if (isBastet2026(baseCharacter) && !targetBastet) baseCharacter = leaveBastet2026Creation(baseCharacter);
                      if (targetAnanasi) {
                        setNewCharacter(beginAnanasi2026Creation(applyGarouTribeFundamentals(baseCharacter, '')));
                        return;
                      }
                      if (targetBastet) {
                        setNewCharacter(beginBastet2026Creation(applyGarouTribeFundamentals(baseCharacter, ''), subfaction.subfaction_id));
                        return;
                      }
                      const updated = handleSubfactionChange(baseCharacter, subfaction.subfaction_id);
                      if (!factionChangeCreationMode && newCharacter.faction === 'human') {
                        setNewCharacter(applyGiftedKinfolkGrant(updated, subfaction.subfaction_id, gameData.merits));
                      } else if (!factionChangeCreationMode && newCharacter.faction === 'shifter') {
                        setNewCharacter(applyGarouTribeFundamentals(updated, subfaction.subfaction_id));
                      } else {
                        setNewCharacter(updated);
                      }
                    }}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      newCharacter.subfaction === subfaction.subfaction_id
                        ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                  >
                    <h4 className="font-bold text-xl capitalize mb-2">{subfaction.subfaction_name}</h4>
                    {choosingChangingBreed && changingBreed.id === 'bastet' && BASTET_2026.tribes[subfaction.subfaction_id] && (
                      <div className="text-sm space-y-1 mb-2">
                        <p className="text-green-400">Tribe fundamentals: {BASTET_2026.tribes[subfaction.subfaction_id].fundamentals.join(', ') || 'None'}</p>
                        {BASTET_2026.tribes[subfaction.subfaction_id].advantage && <p className="text-green-400">Advantage: {BASTET_2026.tribes[subfaction.subfaction_id].advantage}</p>}
                        {BASTET_2026.tribes[subfaction.subfaction_id].yava.map((weakness, index) => (
                          <p key={index} className="text-yellow-400">Yava {index + 1}: {weakness}</p>
                        ))}
                      </div>
                    )}
                    {newCharacter.faction === 'shifter' && subfaction.subfaction_id === 'bone_gnawer' && (
                      <p className="text-sm text-green-400 mb-2">Fundamental: Poison Immunity</p>
                    )}
                    {subfaction.restrictions && (
                      <p className="text-sm text-yellow-400 mb-2">{subfaction.restrictions}</p>
                    )}
                    {subfaction.dormancy_rules && (
                      <p className="text-sm text-red-400 mb-2">Dormancy: {subfaction.dormancy_rules}</p>
                    )}
                    {newCharacter.faction === 'vampire' && getClanCurse(subfaction.subfaction_id) && (
                      <div className="mt-2 p-2 bg-red-900 bg-opacity-20 rounded border border-red-800">
                        <p className="text-xs text-red-300">
                          <span className="font-semibold">Clan Curse:</span> {getClanCurse(subfaction.subfaction_id)}
                        </p>
                      </div>
                    )}
                    
                    {/* Special explanatory text for old Claimed subfactions */}
                    {subfaction.subfaction_id === 'claimed_gorgon' && (
                      <div className="mt-2 p-2 bg-purple-900 bg-opacity-30 rounded border border-purple-700">
                        <p className="text-xs text-purple-200 mb-1">
                          <strong>🐍 Legacy Option:</strong> This creates a pure Gorgon character.
                        </p>
                        <p className="text-xs text-purple-300">
                          💡 <strong>Want dual heritage?</strong> Choose Sorcerer, Ghoul, Kinfolk, or Commoner first, 
                          then select "Claimed by Gorgon" in the next step for characters like "Former Sorcerer claimed by Gorgon."
                        </p>
                      </div>
                    )}
                    
                    {subfaction.subfaction_id === 'claimed_fomori' && (
                      <div className="mt-2 p-2 bg-red-900 bg-opacity-30 rounded border border-red-700">
                        <p className="text-xs text-red-200 mb-1">
                          <strong>👹 Legacy Option:</strong> This creates a pure Fomori character.
                        </p>
                        <p className="text-xs text-red-300">
                          💡 <strong>Want dual heritage?</strong> Choose Sorcerer, Ghoul, Kinfolk, or Commoner first, 
                          then select "Claimed by Fomori" in the next step for characters like "Former Ghoul possessed by Fomori Bane."
                        </p>
                      </div>
                    )}
                  </button>
                ))}
                </div>
              )}
              
              {/* Specter Toggle for Wraiths */}
              {newCharacter.faction === 'wraith' && (
                <div className={`${themeClasses.card} p-5`}>
                  <h4 className="text-xl font-bold mb-1">Are you a Specter?</h4>
                  <p className="text-gray-400 text-sm mb-4">Specters start with Angst 10 and may select Dark Arcanoi as innate trees.</p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        const baseAngst = 4;
                        const darkFiltered = newCharacter.innateTreeIds.filter(id => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === id);
                          return tree?.group !== 'dark_arcanos';
                        });
                        setNewCharacter({
                          ...newCharacter,
                          specter: false,
                          innateTreeIds: darkFiltered,
                          stats: { ...newCharacter.stats, virtue: baseAngst }
                        });
                      }}
                      className={`px-6 py-3 rounded-lg border-2 font-bold transition-all ${
                        !newCharacter.specter
                          ? 'border-blue-500 bg-blue-500 bg-opacity-20 text-blue-300'
                          : 'border-gray-600 text-gray-400 hover:border-gray-400'
                      }`}
                    >
                      No
                    </button>
                    <button
                      onClick={() => setNewCharacter({
                        ...newCharacter,
                        specter: true,
                        stats: { ...newCharacter.stats, virtue: 10 }
                      })}
                      className={`px-6 py-3 rounded-lg border-2 font-bold transition-all ${
                        newCharacter.specter
                          ? 'border-red-500 bg-red-500 bg-opacity-20 text-red-300'
                          : 'border-gray-600 text-gray-400 hover:border-gray-400'
                      }`}
                    >
                      Yes — Angst set to 10
                    </button>
                  </div>
                </div>
              )}

              {/* Wraith Tree Selection */}
              {newCharacter.faction === 'wraith' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select 3 Innate Power Trees (Arcanoi)</h4>
                  <p className="text-gray-400 mb-4">Choose exactly 3 power trees that will be your innate disciplines. Dark Arcanoi are marked with a red border and use innate XP costs (3/6/9).</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => tree.faction === 'wraith')
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        const canSelect = !isSelected && newCharacter.innateTreeIds.length < 3;
                        const canDeselect = isSelected;
                        
                        const isDarkArcanoi = tree.group === 'dark_arcanos';
                        const isSpecterLocked = isDarkArcanoi && !newCharacter.specter;

                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isSpecterLocked) return;
                              if (isSelected) {
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: newCharacter.innateTreeIds.filter(id => id !== tree.tree_id)
                                });
                              } else if (canSelect) {
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: [...newCharacter.innateTreeIds, tree.tree_id]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSpecterLocked
                                ? 'border-gray-700 opacity-40 cursor-not-allowed bg-gray-800'
                                : isSelected
                                  ? 'border-green-500 bg-green-500 bg-opacity-20'
                                  : canSelect
                                    ? isDarkArcanoi
                                      ? 'border-red-500 hover:border-red-400 cursor-pointer bg-red-500 bg-opacity-10'
                                      : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                                    : 'border-gray-700 opacity-50 cursor-not-allowed'
                            }`}
                            disabled={isSpecterLocked || (!canSelect && !canDeselect)}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center">
                                <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                                {isDarkArcanoi && (
                                  <span className="ml-2 px-2 py-1 bg-red-600 text-white text-xs rounded-full">
                                    Dark Arcanoi
                                  </span>
                                )}
                              </div>
                              {isSpecterLocked && (
                                <span className="text-xs text-gray-500 italic">Specter only</span>
                              )}
                              {isSelected && (
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Trees:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 3 ? 'text-green-400' : 'text-yellow-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 3
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length !== 3 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        {newCharacter.innateTreeIds.length === 0 
                          ? 'Please select 3 power trees to continue.'
                          : `Select ${3 - newCharacter.innateTreeIds.length} more tree${3 - newCharacter.innateTreeIds.length === 1 ? '' : 's'} to continue.`
                        }
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-green-600 text-green-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Wraith Shadow Archetype Selection */}
              {newCharacter.faction === 'wraith' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Shadow Archetype</h4>
                  <p className="text-gray-400 mb-2">Choose your Shadow's dominant archetype. This represents the darker aspect of your psyche and grants you access to specific thorn options and powers.</p>
                  
                  <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-2">
                    {gameData.shadowArchetypes.map(archetype => {
                      const isSelected = newCharacter.shadowArchetype === archetype.archetype_id;
                      
                      return (
                        <button
                          key={archetype.archetype_id}
                          onClick={() => {
                            console.log('Selecting shadow archetype:', archetype.archetype_name);
                            console.log('Thorn options:', archetype.thorn_options.split('|'));
                            
                            setNewCharacter({
                              ...newCharacter,
                              shadowArchetype: archetype.archetype_id,
                              thornOptions: archetype.thorn_options.split('|'),
                              selectedThorn: '', // Reset selected thorn when changing archetype
                              fundamentalPowers: newCharacter.fundamentalPowers.filter(p => 
                                !p.startsWith('Shadow') && 
                                p !== 'Brutal Strike' && 
                                p !== 'Hallucination' &&
                                p !== 'Despair' && 
                                p !== 'Silver Tongue' &&
                                p !== 'Horrid Reality' &&
                                p !== 'Smell Fear' &&
                                p !== 'Taunt' &&
                                p !== 'Sense Confidence' &&
                                p !== 'True Form' &&
                                p !== 'Decay' &&
                                p !== 'Mimic' &&
                                p !== 'Wounding Lies' &&
                                p !== 'Hero\'s Stand' &&
                                p !== 'Mass Taunt' &&
                                p !== 'Brittle Bones' &&
                                p !== 'Frenzy Control' &&
                                p !== 'Cloak Gathering' &&

                                p !== 'Meld' &&
                                p !== 'Tainted Revive' &&
                                p !== 'Paralyze' &&
                                p !== 'Majesty' &&
                                p !== 'Tainted Healing Touch' &&
                                p !== 'Terror'
                              )
                            });
                          }}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-red-500 bg-red-500 bg-opacity-20'
                              : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg capitalize">{archetype.archetype_name}</h5>
                            {isSelected && (
                              <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="mt-2">
                            <p className="text-sm text-gray-300 mb-2">{archetype.description}</p>
                            
                            <div className="mt-2">
                              <p className="text-sm text-gray-400 mb-1">RP Examples:</p>
                              <p className="text-sm text-orange-300">{archetype.rp_examples}</p>
                            </div>
                            
                            <div className="mt-2">
                              <p className="text-sm text-gray-400 mb-1">Thorn Options:</p>
                              <p className="text-sm text-red-300">{archetype.thorn_options.split('|').join(' or ')}</p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Archetype:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.shadowArchetype ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.shadowArchetype ? 
                          gameData.shadowArchetypes.find(a => a.archetype_id === newCharacter.shadowArchetype)?.archetype_name || 'Unknown'
                          : 'None'
                        }
                      </span>
                    </div>
                    
                    {!newCharacter.shadowArchetype && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select a Shadow Archetype to continue.
                      </p>
                    )}
                    
                    {newCharacter.shadowArchetype && (
                      <div className="mt-2">
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm capitalize">
                            {gameData.shadowArchetypes.find(a => a.archetype_id === newCharacter.shadowArchetype)?.archetype_name}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400">
                          Available Thorn Options: {newCharacter.thornOptions?.join(', ') || 'None'}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      👤 <strong>Shadow Nature:</strong> Your Shadow Archetype represents the darker impulses of your psyche. When your Shadow dominates, you gain access to these thorns and powers, but may act against your character's normal moral compass.
                    </p>
                  </div>
                </div>
              )}

              {/* Wraith Passion Selection */}
              {newCharacter.faction === 'wraith' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Two Passions</h4>
                  <p className="text-gray-400 mb-3">Choose 2 passions that define your character's emotional drives in undeath. These represent the strongest feelings that anchor you to existence.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {gameData.passions.map(passion => {
                      const isSelected = newCharacter.selectedPassions.includes(passion.passion_id);
                      const canSelect = newCharacter.selectedPassions.length < 2 || isSelected;
                      
                      return (
                        <button
                          key={passion.passion_id}
                          onClick={() => {
                            if (isSelected) {
                              // Remove passion
                              setNewCharacter({
                                ...newCharacter,
                                selectedPassions: newCharacter.selectedPassions.filter(p => p !== passion.passion_id)
                              });
                            } else if (canSelect) {
                              // Add passion
                              setNewCharacter({
                                ...newCharacter,
                                selectedPassions: [...newCharacter.selectedPassions, passion.passion_id]
                              });
                            }
                          }}
                          disabled={!canSelect}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-purple-500 bg-purple-500 bg-opacity-20'
                              : canSelect
                                ? 'border-gray-600 hover:border-gray-400 cursor-pointer'
                                : 'border-gray-700 bg-gray-800 cursor-not-allowed opacity-50'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg capitalize">{passion.passion_name}</h5>
                            {isSelected && (
                              <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="mt-2">
                            <p className="text-xs text-gray-400 mb-1">Example emotions:</p>
                            <p className="text-sm text-gray-300">
                              {passion.example_emotions ? passion.example_emotions.split('|').join(', ') : ''}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Passions:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.selectedPassions.length === 2 ? 'text-purple-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.selectedPassions.length}/2
                      </span>
                    </div>
                    
                    {newCharacter.selectedPassions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.selectedPassions.map(passionId => {
                          const passion = gameData.passions.find(p => p.passion_id === passionId);
                          return passion ? (
                            <span key={passionId} className="px-2 py-1 bg-purple-600 text-purple-100 rounded text-sm capitalize">
                              {passion.passion_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                    
                    {newCharacter.selectedPassions.length < 2 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select {2 - newCharacter.selectedPassions.length} more passion{2 - newCharacter.selectedPassions.length !== 1 ? 's' : ''} to continue.
                      </p>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-purple-600 bg-opacity-20 rounded-lg border border-purple-500">
                    <p className="text-sm text-purple-300">
                      💜 <strong>Passions:</strong> These emotional drives anchor your character to existence and influence roleplay. They represent the strongest feelings that keep you from fading into Oblivion.
                    </p>
                  </div>
                </div>
              )}

              {/* Sorcerer Tree and Fellowship Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' && (
                <div className="space-y-6 mt-5">
                  {/* Sorcerer Power Tree Selection */}
                  {(() => {
                    const SORCERER_IDS = ['animal', 'body', 'curse', 'healer', 'mind', 'patterns', 'perception', 'protection', 'spirit', 'warrior'];
                    const fallenPathIdSet = new Set(gameData.powerTrees.filter(t => t.group === 'fallen_path').map(t => t.tree_id));
                    const sorcererCount = newCharacter.innateTreeIds.filter(id => SORCERER_IDS.includes(id)).length;
                    const fallenPathCount = newCharacter.innateTreeIds.filter(id => fallenPathIdSet.has(id)).length;
                    const selectionComplete = (sorcererCount === 2 && fallenPathCount === 0) || (fallenPathCount === 1 && sorcererCount === 0);

                    return (
                      <div className={`${themeClasses.card} p-5`}>
                        <h4 className="text-xl font-bold mb-2">Select Innate Power Trees</h4>
                        <p className="text-gray-400 mb-3">Choose <strong>2 Sorcerer Trees</strong> — or — <strong>1 Fallen Path</strong>. These are mutually exclusive. Fellowship is a separate optional slot below.</p>

                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                          {/* Basic Sorcerer Trees */}
                          {gameData.powerTrees
                            .filter(tree => tree.faction === 'human' && SORCERER_IDS.includes(tree.tree_id))
                            .map(tree => {
                              const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                              const isBlockedByFallen = !isSelected && fallenPathCount > 0;
                              const isSlotsFull = !isSelected && fallenPathCount === 0 && sorcererCount >= 2;
                              const isLocked = isBlockedByFallen || isSlotsFull;
                              const canSelect = !isSelected && !isLocked;
                              const canDeselect = isSelected;

                              return (
                                <button
                                  key={tree.tree_id}
                                  onClick={() => {
                                    if (isLocked) return;
                                    if (isSelected) {
                                      setNewCharacter({ ...newCharacter, innateTreeIds: newCharacter.innateTreeIds.filter(id => id !== tree.tree_id) });
                                    } else if (canSelect) {
                                      setNewCharacter({ ...newCharacter, innateTreeIds: [...newCharacter.innateTreeIds, tree.tree_id] });
                                    }
                                  }}
                                  className={`p-3 rounded-lg border-2 transition-all text-left relative ${
                                    isLocked
                                      ? 'border-gray-700 opacity-40 cursor-not-allowed bg-gray-800'
                                      : isSelected
                                        ? 'border-green-500 bg-green-500 bg-opacity-20'
                                        : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                                  }`}
                                  disabled={isLocked || (!canSelect && !canDeselect)}
                                >
                                  {isBlockedByFallen && (
                                    <div className="absolute top-2 right-2">
                                      <span className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-400 italic">Fallen Path active</span>
                                    </div>
                                  )}
                                  {isSlotsFull && (
                                    <div className="absolute top-2 right-2">
                                      <span className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-400 italic">Slots full (2/2)</span>
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between mb-2">
                                    <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                                    {isSelected && (
                                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-sm">✓</span>
                                      </div>
                                    )}
                                  </div>
                                  {tree.level1_powers && <div className="mt-2"><p className="text-sm text-gray-400 mb-1">Level 1:</p><p className="text-sm">{tree.level1_powers}</p></div>}
                                  {tree.level2_powers && <div className="mt-2"><p className="text-sm text-gray-400 mb-1">Level 2:</p><p className="text-sm">{tree.level2_powers}</p></div>}
                                  {tree.level3_powers && <div className="mt-2"><p className="text-sm text-gray-400 mb-1">Level 3:</p><p className="text-sm">{tree.level3_powers}</p></div>}
                                </button>
                              );
                            })}

                          {/* Fallen Paths */}
                          {gameData.powerTrees
                            .filter(tree => tree.group === 'fallen_path')
                            .map(tree => {
                              const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                              const isBlockedBySorcerer = !isSelected && sorcererCount > 0;
                              const isOnePathMax = !isSelected && fallenPathCount >= 1;
                              const isLocked = isBlockedBySorcerer || isOnePathMax;
                              const canSelect = !isSelected && !isLocked;
                              const canDeselect = isSelected;

                              return (
                                <button
                                  key={tree.tree_id}
                                  onClick={() => {
                                    if (isLocked) return;
                                    if (isSelected) {
                                      let updatedSelfNerfs = newCharacter.selfNerfs;
                                      if (tree.tree_id === 'madness') {
                                        updatedSelfNerfs = newCharacter.selfNerfs.filter(nerf => nerf.source !== 'madness_tree');
                                      } else if (tree.tree_id === 'ruin') {
                                        updatedSelfNerfs = newCharacter.selfNerfs.filter(nerf => nerf.source !== 'ruin_tree');
                                      }
                                      setNewCharacter({ ...newCharacter, innateTreeIds: newCharacter.innateTreeIds.filter(id => id !== tree.tree_id), selfNerfs: updatedSelfNerfs });
                                    } else if (canSelect) {
                                      if (tree.tree_id === 'madness' || tree.tree_id === 'ruin') {
                                        const derangementList = [
                                          'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                                          'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                                          'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                                        ];
                                        const pathName = tree.tree_id === 'madness' ? 'Madness' : 'Ruin';
                                        const selectedDerangement = prompt(
                                          `The ${pathName} path inflicts psychological damage. Choose a derangement:\n\n` +
                                          derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n') +
                                          '\n\nEnter the number (1-12) of your chosen derangement:'
                                        );
                                        const derangementIndex = parseInt(selectedDerangement) - 1;
                                        if (derangementIndex >= 0 && derangementIndex < derangementList.length) {
                                          const chosenDerangement = derangementList[derangementIndex];
                                          const newDerangement = {
                                            id: Date.now(),
                                            name: `Deranged - ${chosenDerangement}`,
                                            description: `Character has the Deranged flaw from practicing the ${pathName} path, specifically manifesting as ${chosenDerangement}.`,
                                            type: 'derangement',
                                            category: 'Deranged',
                                            source: `${tree.tree_id}_tree`
                                          };
                                          setNewCharacter({ ...newCharacter, innateTreeIds: [...newCharacter.innateTreeIds, tree.tree_id], selfNerfs: [...newCharacter.selfNerfs, newDerangement] });
                                        } else {
                                          alert('Invalid selection. Please try again and choose a number from 1-12.');
                                          return;
                                        }
                                      } else {
                                        setNewCharacter({ ...newCharacter, innateTreeIds: [...newCharacter.innateTreeIds, tree.tree_id] });
                                      }
                                    }
                                  }}
                                  className={`p-3 rounded-lg border-2 transition-all text-left relative ${
                                    isLocked
                                      ? 'border-gray-700 opacity-40 cursor-not-allowed bg-gray-800'
                                      : isSelected
                                        ? 'border-red-500 bg-red-500 bg-opacity-20'
                                        : 'border-red-800 hover:border-red-600 cursor-pointer bg-red-900 bg-opacity-20'
                                  }`}
                                  disabled={isLocked || (!canSelect && !canDeselect)}
                                >
                                  <div className="absolute top-2 right-2">
                                    {isBlockedBySorcerer ? (
                                      <span className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-400 italic">Sorcerer path active</span>
                                    ) : isOnePathMax ? (
                                      <span className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-400 italic">1 path only</span>
                                    ) : (
                                      <span className="px-2 py-1 bg-red-600 bg-opacity-60 rounded text-xs text-red-200 font-medium">FALLEN PATH</span>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between mb-2">
                                    <h5 className="font-bold text-lg capitalize text-red-300">{tree.tree_name}</h5>
                                    {isSelected && (
                                      <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-sm">✓</span>
                                      </div>
                                    )}
                                  </div>
                                  {tree.level1_powers && <div className="mt-2"><p className="text-sm text-red-400 mb-1">Level 1:</p><p className="text-sm text-gray-300">{tree.level1_powers}</p></div>}
                                  {tree.level2_powers && <div className="mt-2"><p className="text-sm text-red-400 mb-1">Level 2:</p><p className="text-sm text-gray-300">{tree.level2_powers}</p></div>}
                                  {tree.level3_powers && <div className="mt-2"><p className="text-sm text-red-400 mb-1">Level 3:</p><p className="text-sm text-gray-300">{tree.level3_powers}</p></div>}
                                </button>
                              );
                            })}
                        </div>

                        <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-300">Selected Trees:</span>
                            <span className={`text-sm font-medium ${selectionComplete ? 'text-green-400' : 'text-yellow-400'}`}>
                              {fallenPathCount > 0 ? 'Fallen Path (1/1)' : `Sorcerer (${sorcererCount}/2)`}
                            </span>
                          </div>
                          {!selectionComplete && (
                            <p className="text-sm text-yellow-400 mt-2">
                              {sorcererCount === 0 && fallenPathCount === 0
                                ? 'Select 2 Sorcerer Trees — or — 1 Fallen Path to continue.'
                                : sorcererCount === 1
                                  ? 'Select 1 more Sorcerer Tree (or deselect to switch to a Fallen Path).'
                                  : ''}
                            </p>
                          )}
                          {newCharacter.innateTreeIds.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {newCharacter.innateTreeIds.map(treeId => {
                                const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                                return tree ? (
                                  <span key={treeId} className={`px-2 py-1 rounded text-sm capitalize ${fallenPathIdSet.has(treeId) ? 'bg-red-600 text-red-100' : 'bg-green-600 text-green-100'}`}>
                                    {tree.tree_name}
                                  </span>
                                ) : null;
                              })}
                            </div>
                          )}
                        </div>

                        <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                          <p className="text-sm text-red-300">
                            ⚠️ <strong>Fallen Paths:</strong> Selecting a Fallen Path is mutually exclusive with Sorcerer Trees — deselect your current trees first to switch. Fallen Paths are innate (3/6/9 XP) but require being Tainted and having a Demon Patron approved by CG before any powers can be used in-game.
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Fellowship Selection */}
                  <div className={`${themeClasses.card} p-5`}>
                    <h4 className="text-xl font-bold mb-2">Select Fellowship (Optional)</h4>
                    <p className="text-gray-400 mb-2">Choose a sorcerer fellowship for additional specialized abilities, or select "No Fellowship" to remain independent. Fellowships provide access to advanced magical traditions.</p>
                    
                    <div className="p-3 bg-green-600 bg-opacity-20 rounded-lg border border-green-500 mb-3">
                      <p className="text-sm text-green-300">
                        💡 <strong>Fellowship Benefits:</strong> If you select a fellowship, you automatically receive both 
                        Mage Lore and your fellowship's specific lore for free. This represents your training in both 
                        general magical theory and your fellowship's specialized techniques.
                      </p>
                    </div>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {/* No Fellowship Option */}
                      <button
                        onClick={() => {
                          setNewCharacter({
                            ...newCharacter,
                            fellowship: null
                          });
                        }}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          !newCharacter.fellowship
                            ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                            : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="font-bold text-lg">No Fellowship</h5>
                          {!newCharacter.fellowship && (
                            <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-sm">✓</span>
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-gray-300">Remain an independent sorcerer without fellowship ties.</p>
                      </button>

                      {/* Fellowship Options */}
                      {gameData.powerTrees
                        .filter(tree => ['ahl_i_batin', 'craftmason', 'messianic_voices', 'old_faith', 'order_of_hermes', 'spirit_talkers', 'valdaermen', 'veneficti'].includes(tree.tree_id))
                        .map(tree => {
                          const isSelected = newCharacter.fellowship === tree.tree_id;
                          
                          return (
                            <button
                              key={tree.tree_id}
                              onClick={() => {
                                setNewCharacter({
                                  ...newCharacter,
                                  fellowship: isSelected ? null : tree.tree_id
                                });
                              }}
                              className={`p-3 rounded-lg border-2 transition-all text-left ${
                                isSelected
                                  ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                                  : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                                {isSelected && (
                                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                    <span className="text-white text-sm">✓</span>
                                  </div>
                                )}
                              </div>
                              
                              {tree.level1_powers && (
                                <div className="mt-2">
                                  <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                  <p className="text-sm">{tree.level1_powers}</p>
                                </div>
                              )}
                              
                              {tree.level2_powers && (
                                <div className="mt-2">
                                  <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                  <p className="text-sm">{tree.level2_powers}</p>
                                </div>
                              )}
                              
                              {tree.level3_powers && (
                                <div className="mt-2">
                                  <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                  <p className="text-sm">{tree.level3_powers}</p>
                                </div>
                              )}
                            </button>
                          );
                        })}
                    </div>
                    
                    <div className="mt-3 p-3 bg-blue-600 bg-opacity-20 rounded-lg">
                      <p className="text-sm text-blue-300">
                        Fellowship selection is optional. You can change or join a fellowship later during advancement.
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Black Spiral Dancer Mandatory Derangement & Wyrm Gift Selection */}
              {newCharacter.faction === 'shifter' && newCharacter.subfaction === 'black_spiral_dancer' && (
                <div className="space-y-6 mt-5">
                  {/* Mandatory Derangement for Black Spiral Dancers */}
                  <div className={`${themeClasses.card} p-5`}>
                    <h4 className="text-xl font-bold mb-2 text-red-400">⚠️ Mandatory Derangement Selection</h4>
                    <p className="text-gray-400 mb-3">
                      As a Black Spiral Dancer, you must select one derangement that represents the psychological corruption 
                      and madness inflicted by the Wyrm. This is a mandatory character limitation.
                    </p>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {[
                        'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                        'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                        'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                      ].map(derangement => {
                        const isSelected = newCharacter.selfNerfs.some(nerf => 
                          nerf.name === `Deranged - ${derangement}` && nerf.source === 'black_spiral_dancer'
                        );
                        
                        return (
                          <button
                            key={derangement}
                            onClick={() => {
                              if (isSelected) {
                                // Remove the derangement
                                setNewCharacter({
                                  ...newCharacter,
                                  selfNerfs: newCharacter.selfNerfs.filter(nerf => 
                                    !(nerf.name === `Deranged - ${derangement}` && nerf.source === 'black_spiral_dancer')
                                  )
                                });
                              } else {
                                // Remove any existing Black Spiral Dancer derangement first (only one allowed)
                                const filteredNerfs = newCharacter.selfNerfs.filter(nerf => 
                                  nerf.source !== 'black_spiral_dancer'
                                );
                                
                                // Add the new derangement
                                const newNerf = {
                                  id: Date.now(),
                                  name: `Deranged - ${derangement}`,
                                  description: `Character has the Deranged flaw from Wyrm corruption as a Black Spiral Dancer, specifically manifesting as ${derangement}.`,
                                  type: 'derangement',
                                  category: 'Deranged',
                                  source: 'black_spiral_dancer'
                                };
                                
                                setNewCharacter({
                                  ...newCharacter,
                                  selfNerfs: [...filteredNerfs, newNerf]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg">{derangement}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    
                    <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-300">Selected Derangement:</span>
                        <span className={`text-sm font-medium ${
                          newCharacter.selfNerfs.some(nerf => nerf.source === 'black_spiral_dancer') ? 'text-red-400' : 'text-gray-400'
                        }`}>
                          {newCharacter.selfNerfs.find(nerf => nerf.source === 'black_spiral_dancer')?.name.replace('Deranged - ', '') || 'None'}
                        </span>
                      </div>
                      
                      {!newCharacter.selfNerfs.some(nerf => nerf.source === 'black_spiral_dancer') && (
                        <p className="text-sm text-red-400 mt-2">
                          ⚠️ You must select a derangement to continue. This is mandatory for Black Spiral Dancers.
                        </p>
                      )}
                      
                      {newCharacter.selfNerfs.some(nerf => nerf.source === 'black_spiral_dancer') && (
                        <div className="mt-2">
                          <span className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm">
                            {newCharacter.selfNerfs.find(nerf => nerf.source === 'black_spiral_dancer')?.name.replace('Deranged - ', '')}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                      <p className="text-sm text-red-300">
                        🐺 <strong>Wyrm Corruption:</strong> Black Spiral Dancers are wholly corrupted by the Wyrm. This derangement represents the mental trauma and madness inflicted by your tribal corruption.
                      </p>
                    </div>
                  </div>
                  
                  {/* Wyrm Gift Selection */}
                  <div className={`${themeClasses.card} p-5`}>
                    <h4 className="text-xl font-bold mb-2">Select Wyrm Gift</h4>
                    <p className="text-gray-400 mb-2">As a Black Spiral Dancer, choose one Wyrm gift that represents your corruption by the Wyrm. This will be your innate power tree.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              const wyrmGifts = ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'];
                              if (isSelected) {
                                // Remove derangement if deselecting madness_wyrm
                                let updatedSelfNerfs = newCharacter.selfNerfs;
                                if (tree.tree_id === 'madness_wyrm') {
                                  updatedSelfNerfs = newCharacter.selfNerfs.filter(nerf => 
                                    nerf.source !== 'madness_wyrm_gift'
                                  );
                                }
                                
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: newCharacter.innateTreeIds.filter(id => id !== tree.tree_id),
                                  selfNerfs: updatedSelfNerfs
                                });
                              } else {
                                // Remove any other Wyrm gifts and add this one
                                const filteredTreeIds = newCharacter.innateTreeIds.filter(id => !wyrmGifts.includes(id));
                                
                                // If selecting madness_wyrm, require additional derangement
                                if (tree.tree_id === 'madness_wyrm') {
                                  const derangementList = [
                                    'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                                    'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                                    'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                                  ];
                                  
                                  const selectedDerangement = prompt(
                                    `The Madness (Wyrm) gift inflicts additional psychological damage beyond your tribal corruption. Choose a second derangement:\n\n` +
                                    derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n') +
                                    '\n\nEnter the number (1-12) of your chosen derangement, or click Cancel to select this gift without additional derangement:'
                                  );
                                  
                                  if (selectedDerangement === null) {
                                    // User clicked Cancel - just add the tree without additional derangement
                                    setNewCharacter({
                                      ...newCharacter,
                                      innateTreeIds: [...filteredTreeIds, tree.tree_id]
                                    });
                                  } else {
                                    const derangementIndex = parseInt(selectedDerangement) - 1;
                                    if (derangementIndex >= 0 && derangementIndex < derangementList.length) {
                                      const chosenDerangement = derangementList[derangementIndex];
                                      
                                      // Add the tree and the additional derangement
                                      const newDerangement = {
                                        id: Date.now(),
                                        name: `Deranged - ${chosenDerangement}`,
                                        description: `Character has an additional Deranged flaw from the Madness (Wyrm) gift beyond their tribal corruption, specifically manifesting as ${chosenDerangement}.`,
                                        type: 'derangement',
                                        category: 'Deranged',
                                        source: 'madness_wyrm_gift'
                                      };
                                      
                                      setNewCharacter({
                                        ...newCharacter,
                                        innateTreeIds: [...filteredTreeIds, tree.tree_id],
                                        selfNerfs: [...newCharacter.selfNerfs, newDerangement]
                                      });
                                    } else {
                                      alert('Invalid selection. Please try again and choose a number from 1-12, or click Cancel.');
                                      return;
                                    }
                                  }
                                } else {
                                  // Regular tree selection
                                  setNewCharacter({
                                    ...newCharacter,
                                    innateTreeIds: [...filteredTreeIds, tree.tree_id]
                                  });
                                }
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left relative ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-red-800 hover:border-red-600 cursor-pointer bg-red-900 bg-opacity-20'
                            }`}
                          >
                            <div className="absolute top-2 right-2">
                              <span className="px-2 py-1 bg-red-600 bg-opacity-60 rounded text-xs text-red-200 font-medium">
                                WYRM GIFT
                              </span>
                            </div>
                            
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize text-red-300">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-red-400 mb-1">Level 1:</p>
                                <p className="text-sm text-gray-300">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-red-400 mb-1">Level 2:</p>
                                <p className="text-sm text-gray-300">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-red-400 mb-1">Level 3:</p>
                                <p className="text-sm text-gray-300">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Wyrm Gift:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 1 ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 1
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length === 0 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select one Wyrm gift to continue.
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      🐺 <strong>Wyrm Corruption:</strong> Black Spiral Dancers are wholly corrupted by the Wyrm. Your chosen gift represents the primary manifestation of this corruption in your character.
                    </p>
                  </div>
                  </div>
                </div>
              )}
              
              {isFallenFera2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Original Fera Tribe</h4>
                  <p className="text-gray-400 mb-3">Choose the tribe you belonged to before falling to the Wyrm.</p>
                  <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-2">
                    {FALLEN_FERA_2026.originalTribes.map(tribeId => {
                      const isSelected = newCharacter.fallenFeraOriginalTribe === tribeId;
                      const fallenName = FALLEN_FERA_2026.fallenNames[tribeId];
                      return (
                        <button key={tribeId} type="button" onClick={() => setNewCharacter({ ...newCharacter, fallenFeraOriginalTribe: tribeId })}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${isSelected ? 'border-green-500 bg-green-500 bg-opacity-20' : 'border-gray-600 hover:border-green-400'}`}>
                          <div className="flex items-center justify-between"><h5 className="font-bold capitalize">{tribeId.replace(/_/g, ' ')}</h5>{isSelected && <span className="text-green-300">✓</span>}</div>
                          {fallenName && <p className="text-xs text-red-400 mt-1">Fallen name: {fallenName}</p>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm text-gray-400 mt-3">The original tribe retains its lore and gift access; Fallen Fera gain the additional Fallen Fera lore and Wyrm gift.</p>
                </div>
              )}

              {/* Fallen Fera Mandatory Derangement & Wyrm Gift Selection */}
              {newCharacter.faction === 'shifter' && newCharacter.subfaction === 'fallen_fera' && (
                <div className="space-y-6 mt-5">
                  {/* Mandatory Derangement for Fallen Fera */}
                  <div className={`${themeClasses.card} p-5`}>
                    <h4 className="text-xl font-bold mb-2 text-red-400">⚠️ Mandatory Derangement Selection</h4>
                    <p className="text-gray-400 mb-3">
                      As a Fallen Fera, you must select one derangement that represents the psychological corruption 
                      and trauma inflicted by the Wyrm on your kind. This is a mandatory character limitation.
                    </p>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {[
                        'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                        'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                        'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                      ].map(derangement => {
                        const isSelected = newCharacter.selfNerfs.some(nerf => 
                          nerf.name === `Deranged - ${derangement}` && nerf.source === 'fallen_fera'
                        );
                        
                        return (
                          <button
                            key={derangement}
                            onClick={() => {
                              if (isSelected) {
                                // Remove the derangement
                                setNewCharacter({
                                  ...newCharacter,
                                  selfNerfs: newCharacter.selfNerfs.filter(nerf => 
                                    !(nerf.name === `Deranged - ${derangement}` && nerf.source === 'fallen_fera')
                                  )
                                });
                              } else {
                                // Remove any existing Fallen Fera derangement first (only one allowed)
                                const filteredNerfs = newCharacter.selfNerfs.filter(nerf => 
                                  nerf.source !== 'fallen_fera'
                                );
                                
                                // Add the new derangement
                                const newNerf = {
                                  id: Date.now(),
                                  name: `Deranged - ${derangement}`,
                                  description: `Character has the Deranged flaw from Wyrm corruption as a Fallen Fera, specifically manifesting as ${derangement}.`,
                                  type: 'derangement',
                                  category: 'Deranged',
                                  source: 'fallen_fera'
                                };
                                
                                setNewCharacter({
                                  ...newCharacter,
                                  selfNerfs: [...filteredNerfs, newNerf]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg">{derangement}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    
                    <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-300">Selected Derangement:</span>
                        <span className={`text-sm font-medium ${
                          newCharacter.selfNerfs.some(nerf => nerf.source === 'fallen_fera') ? 'text-red-400' : 'text-gray-400'
                        }`}>
                          {newCharacter.selfNerfs.find(nerf => nerf.source === 'fallen_fera')?.name.replace('Deranged - ', '') || 'None'}
                        </span>
                      </div>
                      
                      {!newCharacter.selfNerfs.some(nerf => nerf.source === 'fallen_fera') && (
                        <p className="text-sm text-red-400 mt-2">
                          ⚠️ You must select a derangement to continue. This is mandatory for Fallen Fera.
                        </p>
                      )}
                      
                      {newCharacter.selfNerfs.some(nerf => nerf.source === 'fallen_fera') && (
                        <div className="mt-2">
                          <span className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm">
                            {newCharacter.selfNerfs.find(nerf => nerf.source === 'fallen_fera')?.name.replace('Deranged - ', '')}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                      <p className="text-sm text-red-300">
                        🌑 <strong>Fallen Corruption:</strong> The Wyrm's influence has not only corrupted your natural abilities 
                        but also left deep psychological scars. This derangement represents the mental trauma of your fall.
                      </p>
                    </div>
                  </div>

                  {/* Wyrm Gift Selection */}
                  <div className={`${themeClasses.card} p-5`}>
                    <h4 className="text-xl font-bold mb-2">Select Wyrm Gift</h4>
                    <p className="text-gray-400 mb-2">As a Fallen Fera, choose one Wyrm gift that represents how the Wyrm has corrupted your kind. This will be your innate power tree.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              const wyrmGifts = ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'];
                              if (isSelected) {
                                // Remove derangement if deselecting madness_wyrm
                                let updatedSelfNerfs = newCharacter.selfNerfs;
                                if (tree.tree_id === 'madness_wyrm') {
                                  updatedSelfNerfs = newCharacter.selfNerfs.filter(nerf => 
                                    nerf.source !== 'madness_wyrm_gift'
                                  );
                                }
                                
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: newCharacter.innateTreeIds.filter(id => id !== tree.tree_id),
                                  selfNerfs: updatedSelfNerfs
                                });
                              } else {
                                // Remove any other Wyrm gifts and add this one
                                const filteredTreeIds = newCharacter.innateTreeIds.filter(id => !wyrmGifts.includes(id));
                                
                                // If selecting madness_wyrm, require additional derangement
                                if (tree.tree_id === 'madness_wyrm') {
                                  const derangementList = [
                                    'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                                    'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                                    'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                                  ];
                                  
                                  const selectedDerangement = prompt(
                                    `The Madness (Wyrm) gift inflicts additional psychological damage beyond your natural corruption. Choose a second derangement:\n\n` +
                                    derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n') +
                                    '\n\nEnter the number (1-12) of your chosen derangement, or click Cancel to select this gift without additional derangement:'
                                  );
                                  
                                  if (selectedDerangement === null) {
                                    // User clicked Cancel - just add the tree without additional derangement
                                    setNewCharacter({
                                      ...newCharacter,
                                      innateTreeIds: [...filteredTreeIds, tree.tree_id]
                                    });
                                  } else {
                                    const derangementIndex = parseInt(selectedDerangement) - 1;
                                    if (derangementIndex >= 0 && derangementIndex < derangementList.length) {
                                      const chosenDerangement = derangementList[derangementIndex];
                                      
                                      // Add the tree and the additional derangement
                                      const newDerangement = {
                                        id: Date.now(),
                                        name: `Deranged - ${chosenDerangement}`,
                                        description: `Character has an additional Deranged flaw from the Madness (Wyrm) gift beyond their natural corruption, specifically manifesting as ${chosenDerangement}.`,
                                        type: 'derangement',
                                        category: 'Deranged',
                                        source: 'madness_wyrm_gift'
                                      };
                                      
                                      setNewCharacter({
                                        ...newCharacter,
                                        innateTreeIds: [...filteredTreeIds, tree.tree_id],
                                        selfNerfs: [...newCharacter.selfNerfs, newDerangement]
                                      });
                                    } else {
                                      alert('Invalid selection. Please try again and choose a number from 1-12, or click Cancel.');
                                      return;
                                    }
                                  }
                                } else {
                                  // Regular tree selection
                                  setNewCharacter({
                                    ...newCharacter,
                                    innateTreeIds: [...filteredTreeIds, tree.tree_id]
                                  });
                                }
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left relative ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-red-800 hover:border-red-600 cursor-pointer bg-red-900 bg-opacity-20'
                            }`}
                          >
                            <div className="absolute top-2 right-2">
                              <span className="px-2 py-1 bg-red-600 bg-opacity-60 rounded text-xs text-red-200 font-medium">
                                WYRM GIFT
                              </span>
                            </div>
                            
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize text-red-300">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-red-400 mb-1">Level 1:</p>
                                <p className="text-sm text-gray-300">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-red-400 mb-1">Level 2:</p>
                                <p className="text-sm text-gray-300">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-red-400 mb-1">Level 3:</p>
                                <p className="text-sm text-gray-300">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Wyrm Gift:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.filter(id => ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(id)).length === 1 ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.innateTreeIds.filter(id => ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(id)).length} / 1
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.filter(id => ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(id)).length === 0 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select one Wyrm gift to continue.
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      🌑 <strong>Fallen Nature:</strong> Fallen Fera are fera who have been corrupted by the Wyrm. Your chosen gift represents the specific way the Wyrm has twisted your natural abilities.
                    </p>
                  </div>
                  </div>
                </div>
              )}
              
              {/* Caitiff Tree Selection */}
              {newCharacter.faction === 'vampire' && newCharacter.subfaction === 'caitiff' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select 3 Vampire Disciplines</h4>
                  <p className="text-gray-400 mb-2">As a Caitiff, pick three of: Animalism, Auspex, Celerity, Dominate, Fortitude, Obfuscate, Potence, or Presence.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => tree.faction === 'vampire' && 
                        ['animalism', 'auspex', 'celerity', 'dominate', 'fortitude', 'obfuscate', 'potence', 'presence'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        const canSelect = !isSelected && newCharacter.innateTreeIds.length < 3;
                        const canDeselect = isSelected;
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isSelected) {
                                // Deselect tree
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: newCharacter.innateTreeIds.filter(id => id !== tree.tree_id)
                                });
                              } else if (canSelect) {
                                // Select tree
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: [...newCharacter.innateTreeIds, tree.tree_id]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : canSelect
                                  ? 'border-gray-600 hover:border-gray-400 cursor-pointer'
                                  : 'border-gray-700 opacity-50 cursor-not-allowed'
                            }`}
                            disabled={!canSelect && !canDeselect}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Disciplines:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 3 ? 'text-red-400' : 'text-yellow-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 3
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length !== 3 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        {newCharacter.innateTreeIds.length === 0 
                          ? 'Please select 3 vampire disciplines to continue.'
                          : `Select ${3 - newCharacter.innateTreeIds.length} more discipline${3 - newCharacter.innateTreeIds.length === 1 ? '' : 's'} to continue.`
                        }
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Natus Mandatory Flaw Selection */}
              {newCharacter.faction === 'shifter' && ['natus', 'bastet_natus'].includes(newCharacter.breed) && !factionChangeCreationMode && (
                <div className="space-y-6 mt-5">
                  {/* Mandatory Flaw for Natus */}
                  <div className={`${themeClasses.card} p-5`}>
                    <h4 className="text-xl font-bold mb-2 text-red-400">⚠️ Mandatory Flaw Selection</h4>
                    <p className="text-gray-400 mb-3">
                      {isBastet2026(newCharacter)
                        ? 'Natus Bastet must select one flaw.'
                        : 'As a Natus, you must select one flaw that represents the physical and mental toll of your supernatural nature. This is a mandatory character limitation.'}
                    </p>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {[
                        'Deranged', 'Fragile', 'Hemophilia', 'Horns', 'Lame', 'Mute',
                        'No Claws', 'Puny', 'Restricted Form', 'Tail',
                        'Withered Arm', 'Weak Musculature'
                      ].map(flaw => {
                        const isSelected = newCharacter.selfNerfs.some(nerf => 
                          nerf.name === flaw && nerf.source === 'natus'
                        ) || (flaw === 'Deranged' && newCharacter.selfNerfs.some(nerf => 
                          nerf.name?.startsWith('Deranged - ') && nerf.source === 'natus'
                        ));
                        
                        return (
                          <button
                            key={flaw}
                            onClick={() => {
                              if (isSelected) {
                                // Remove the flaw
                                setNewCharacter({
                                  ...newCharacter,
                                  selfNerfs: newCharacter.selfNerfs.filter(nerf => 
                                    !(nerf.source === 'natus' && (nerf.name === flaw || (flaw === 'Deranged' && nerf.name?.startsWith('Deranged - '))))
                                  )
                                });
                              } else {
                                // Remove any existing Natus flaw first (only one allowed)
                                const filteredNerfs = newCharacter.selfNerfs.filter(nerf => 
                                  nerf.source !== 'natus'
                                );
                                
                                if (flaw === 'Deranged') {
                                  const derangementList = [
                                    'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                                    'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                                    'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                                  ];
                                  
                                  const selectedDerangement = prompt(
                                    `The Deranged flaw requires specifying a type of mental affliction. Choose one:\n\n` +
                                    derangementList.map((d, i) => `${i + 1}. ${d}`).join('\n') +
                                    '\n\nEnter the number (1-12) of your chosen derangement:'
                                  );
                                  
                                  const derangementIndex = parseInt(selectedDerangement) - 1;
                                  if (derangementIndex >= 0 && derangementIndex < derangementList.length) {
                                    const chosenDerangement = derangementList[derangementIndex];
                                    
                                    // Add the deranged flaw
                                    const newFlaw = {
                                      id: Date.now(),
                                      name: `Deranged - ${chosenDerangement}`,
                                      description: `Character has the Deranged flaw from their Natus nature, specifically manifesting as ${chosenDerangement}.`,
                                      type: 'flaw',
                                      category: 'Deranged',
                                      source: 'natus'
                                    };
                                    
                                    setNewCharacter({
                                      ...newCharacter,
                                      selfNerfs: [...filteredNerfs, newFlaw]
                                    });
                                  } else {
                                    alert('Invalid selection. Please try again and choose a number from 1-12.');
                                    return;
                                  }
                                } else {
                                  // Add the regular flaw
                                  const newFlaw = {
                                    id: Date.now(),
                                    name: flaw,
                                    description: `Character has the ${flaw} flaw from their Natus nature.`,
                                    type: 'flaw',
                                    category: flaw,
                                    source: 'natus'
                                  };
                                  
                                  setNewCharacter({
                                    ...newCharacter,
                                    selfNerfs: [...filteredNerfs, newFlaw]
                                  });
                                }
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg">{flaw}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    
                    <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-300">Selected Flaw:</span>
                        <span className={`text-sm font-medium ${
                          newCharacter.selfNerfs.some(nerf => nerf.source === 'natus') ? 'text-red-400' : 'text-gray-400'
                        }`}>
                          {newCharacter.selfNerfs.find(nerf => nerf.source === 'natus')?.name || 'None'}
                        </span>
                      </div>
                      
                      {!newCharacter.selfNerfs.some(nerf => nerf.source === 'natus') && (
                        <p className="text-sm text-red-400 mt-2">
                          ⚠️ You must select a flaw to continue. This is mandatory for Natus characters.
                        </p>
                      )}
                      
                      {newCharacter.selfNerfs.some(nerf => nerf.source === 'natus') && (
                        <div className="mt-2">
                          <p className="text-sm text-gray-300">
                            {newCharacter.selfNerfs.find(nerf => nerf.source === 'natus')?.description}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {!isBastet2026(newCharacter) && <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                      <p className="text-sm text-red-300">
                        🧬 <strong>Supernatural Toll:</strong> Natus characters bear the physical and mental burden of their unnatural existence. This flaw represents the price of your supernatural nature.
                      </p>
                    </div>}
                  </div>
                </div>
              )}
              
              {/* Malkavian Derangement Selection */}
              {newCharacter.faction === 'vampire' && newCharacter.subfaction === 'malkavian' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Malkavian Derangement</h4>
                  <p className="text-gray-400 mb-2">The curse of Malkav affects all members of the clan. Choose one derangement that reflects your character's particular madness.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {[
                      'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                      'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                      'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                    ].map(derangement => {
                      const isSelected = newCharacter.selfNerfs.some(nerf => 
                        nerf.name === `Deranged - ${derangement}` && nerf.source === 'malkavian'
                      );
                      
                      return (
                        <button
                          key={derangement}
                          onClick={() => {
                            if (isSelected) {
                              // Remove this derangement
                              setNewCharacter({
                                ...newCharacter,
                                selfNerfs: newCharacter.selfNerfs.filter(nerf => 
                                  !(nerf.name === `Deranged - ${derangement}` && nerf.source === 'malkavian')
                                )
                              });
                            } else {
                              // Remove any other Malkavian derangement and add this one
                              const filteredNerfs = newCharacter.selfNerfs.filter(nerf => 
                                nerf.source !== 'malkavian'
                              );
                              
                              const newDerangement = {
                                id: Date.now(),
                                name: `Deranged - ${derangement}`,
                                description: `Character has a Deranged flaw from their connection to Malkavian madness, specifically manifesting as ${derangement}.`,
                                type: 'derangement',
                                category: 'Deranged',
                                source: 'malkavian'
                              };
                              
                              setNewCharacter({
                                ...newCharacter,
                                selfNerfs: [...filteredNerfs, newDerangement]
                              });
                            }
                          }}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-red-500 bg-red-500 bg-opacity-20'
                              : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg">{derangement}</h5>
                            {isSelected && (
                              <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="text-sm text-gray-300">
                            {derangement === 'Amnesia' && 'You have trouble remembering past events.'}
                            {derangement === 'Aphasia' && 'You are unable to speak coherently.'}
                            {derangement === 'Melancholia' && 'You are extremely depressed and difficult to motivate.'}
                            {derangement === 'Delusional' && 'You believe in a reality that simply doesn\'t exist.'}
                            {derangement === 'Masochism' && 'You drive others to cause you pain.'}
                            {derangement === 'Megalomania' && 'You must seek to control things.'}
                            {derangement === 'Multiple Personality Disorder' && 'You have several distinct personalities, only one of which manifests at any given time.'}
                            {derangement === 'Obsessive Compulsion' && 'You have a specific order that things must be kept in. If it is out of place, you will replace it.'}
                            {derangement === 'Paranoia' && 'You consider everything a threat.'}
                            {derangement === 'Regression' && 'Your mind has reverted to a childlike state to protect itself from the world.'}
                            {derangement === 'Schizophrenia' && 'You hear voices and follow their instructions.'}
                            {derangement === 'Synesthesia' && 'You are in a permanent hallucinatory state.'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Derangement:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.selfNerfs.some(nerf => nerf.source === 'malkavian') ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.selfNerfs.find(nerf => nerf.source === 'malkavian')?.name.replace('Deranged - ', '') || 'None'}
                      </span>
                    </div>
                    
                    {!newCharacter.selfNerfs.some(nerf => nerf.source === 'malkavian') && (
                      <p className="text-sm text-red-400 mt-2">
                        ⚠️ You must select a derangement to continue. This is mandatory for Malkavians.
                      </p>
                    )}
                    
                    {newCharacter.selfNerfs.some(nerf => nerf.source === 'malkavian') && (
                      <div className="mt-2">
                        <span className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm">
                          {newCharacter.selfNerfs.find(nerf => nerf.source === 'malkavian')?.name.replace('Deranged - ', '')}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      🧠 <strong>Curse of Malkav:</strong> All Malkavians are touched by madness as part of their vampiric nature. This derangement represents the specific way insanity manifests in your character. It affects roleplay and may have mechanical consequences.
                    </p>
                  </div>
                </div>
              )}
              
              {/* Faithful Bounty Tree Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Faithful Bounty Tree</h4>
                  <p className="text-gray-400 mb-2">As one of the Faithful, choose one bounty tree that represents your divine calling. This will be your only innate power tree - you cannot learn other trees.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['affinity', 'champion', 'discernment', 'purity', 'solace', 'spiritual'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isSelected) {
                                // Deselect tree
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: []
                                });
                              } else {
                                // Select tree (only one allowed)
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: [tree.tree_id]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-yellow-500 bg-yellow-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Bounty:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 1 ? 'text-yellow-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 1
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length === 0 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select one bounty tree to continue.
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-yellow-600 text-yellow-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-yellow-600 bg-opacity-20 rounded-lg border border-yellow-500">
                    <p className="text-sm text-yellow-300">
                      ⚡ <strong>Divine Restriction:</strong> The Faithful are bound by divine covenant. You can only ever learn powers from your chosen bounty tree and cannot access other magical traditions.
                    </p>
                  </div>
                </div>
              )}
              
              {/* Drone Tree Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Weaver Trees</h4>
                  <p className="text-gray-400 mb-2">As a Claimed Drone, you have access to all Weaver paradigms as innate power trees. All three trees (Stasis, Weaver, Onesong) are automatically available to you at innate costs (3/6/9 XP). You also possess Regeneration 3 as an innate power.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['stasis', 'weaver', 'onesong'].includes(tree.tree_id))
                      .map(tree => {
                        return (
                          <div
                            key={tree.tree_id}
                            className="p-3 rounded-lg border-2 border-cyan-500 bg-cyan-500 bg-opacity-20"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              <div className="w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Innate Trees:</span>
                      <span className="text-sm font-medium text-cyan-400">
                        3 / 3 (All Weaver Trees)
                      </span>
                    </div>
                    
                    <div className="mt-2 flex flex-wrap gap-2">
                      {['stasis', 'weaver', 'onesong'].map(treeId => {
                        const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                        return tree ? (
                          <span
                            key={treeId}
                            className="px-2 py-1 bg-cyan-600 text-cyan-100 rounded text-sm capitalize"
                          >
                            {tree.tree_name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                  
                  <div className="mt-3 p-3 bg-cyan-600 bg-opacity-20 rounded-lg border border-cyan-500">
                    <p className="text-sm text-cyan-300">
                      🕷️ <strong>Pattern Web Binding:</strong> Claimed Drones are bound to the Weaver's Pattern Web. All Weaver paradigms (Stasis, Weaver, Onesong) are innate to you at 3/6/9 XP costs.
                    </p>
                  </div>
                  
                  <div className="mt-3 p-3 bg-green-600 bg-opacity-20 rounded-lg border border-green-500">
                    <p className="text-sm text-green-300">
                      ⚡ <strong>Innate Regeneration:</strong> Claimed Drones also possess Regeneration 3 as an innate power, representing their enhanced Pattern Web connection.
                    </p>
                  </div>
                </div>
              )}

              {/* Drone Free Power Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select 3 Free Power Dots</h4>
                  <p className="text-gray-400 mb-2">As a Claimed Drone, you may select 3 free dots of powers from your Weaver trees during character creation. These can be distributed across any combination of your innate trees.</p>
                  
                  <div className="space-y-4">
                    {['stasis', 'weaver', 'onesong'].map(treeId => {
                      const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                      if (!tree) return null;
                      
                      const currentLevels = newCharacter.powers?.[treeId] || {};
                      
                      return (
                        <div key={treeId} className="p-3 border border-cyan-500 rounded-lg bg-cyan-500 bg-opacity-10">
                          <h5 className="font-bold text-lg capitalize mb-2">{tree.tree_name}</h5>
                          <div className="space-y-2">
                            {[1, 2, 3].map(level => {
                              const hasLevel = currentLevels[level];
                              const cannotLearnYet = level > 1 && !currentLevels[level - 1];
                              const totalFreeDots = Object.values(newCharacter.powers || {}).reduce((total, treePowers) => 
                                total + Object.values(treePowers).length, 0);
                              const canAfford = totalFreeDots < 3;
                              
                              return (
                                <div key={level} className={`p-3 rounded border transition-all ${
                                  hasLevel
                                    ? 'border-green-400 bg-green-400 bg-opacity-20'
                                    : canAfford && !cannotLearnYet
                                      ? 'border-blue-400 bg-blue-400 bg-opacity-10 cursor-pointer hover:bg-blue-400 hover:bg-opacity-20'
                                      : 'border-gray-600 bg-gray-700 bg-opacity-30 opacity-60'
                                }`}>
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                      <div className="flex items-center mb-1">
                                        <span className="font-medium">Level {level}</span>
                                        {hasLevel && (
                                          <span className="ml-2 text-green-400 text-sm">✓ Selected</span>
                                        )}
                                        {cannotLearnYet && (
                                          <span className="ml-2 text-yellow-400 text-sm">Requires Level {level - 1}</span>
                                        )}
                                      </div>
                                      <div className="text-sm text-gray-300">
                                        {tree[`level${level}_powers`]?.split('|').join(', ') || 'No powers listed'}
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      {hasLevel && (
                                        <button
                                          onClick={() => {
                                            const updatedPowers = { ...newCharacter.powers };
                                            if (updatedPowers[treeId]) {
                                              delete updatedPowers[treeId][level];
                                              if (Object.keys(updatedPowers[treeId]).length === 0) {
                                                delete updatedPowers[treeId];
                                              }
                                            }
                                            setNewCharacter({
                                              ...newCharacter,
                                              powers: updatedPowers
                                            });
                                          }}
                                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm"
                                        >
                                          Remove
                                        </button>
                                      )}
                                      {!hasLevel && canAfford && !cannotLearnYet && (
                                        <button
                                          onClick={() => {
                                            const updatedPowers = { ...newCharacter.powers };
                                            if (!updatedPowers[treeId]) {
                                              updatedPowers[treeId] = {};
                                            }
                                            updatedPowers[treeId][level] = true;
                                            setNewCharacter({
                                              ...newCharacter,
                                              powers: updatedPowers
                                            });
                                          }}
                                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                                        >
                                          Select (FREE)
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Free Dots Used:</span>
                      <span className={`text-sm font-medium ${
                        Object.values(newCharacter.powers || {}).reduce((total, treePowers) => 
                          total + Object.values(treePowers).length, 0) === 3 ? 'text-green-400' : 'text-cyan-400'
                      }`}>
                        {Object.values(newCharacter.powers || {}).reduce((total, treePowers) => 
                          total + Object.values(treePowers).length, 0)} / 3
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-3 p-3 bg-blue-600 bg-opacity-20 rounded-lg border border-blue-500">
                    <p className="text-sm text-blue-300">
                      💡 <strong>Creation Bonus:</strong> These 3 free power dots are only available during character creation. You can distribute them however you like across your Weaver trees, but must follow normal prerequisites (Level 1 before Level 2, etc.).
                    </p>
                  </div>
                </div>
              )}
              
              {/* Fomori Tree Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_fomori' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Fomori Tree</h4>
                  <p className="text-gray-400 mb-2">As a Claimed Fomori, choose one Bane manifestation that represents your possession by a Wyrm spirit. This will be your only innate power tree.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['enticer', 'ferectori', 'gorehound', 'toad'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isSelected) {
                                // Deselect tree
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: []
                                });
                              } else {
                                // Select tree (only one allowed)
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: [tree.tree_id]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                            
                          {tree.tree_id === 'toad' && (
                            <div className="mt-2 p-2 bg-yellow-600 bg-opacity-20 rounded border border-yellow-500">
                              <p className="text-xs text-yellow-300">
                                ⚠️ <strong>Mutation:</strong> Learning any power from this tree also grants at least one Mutation.
                              </p>
                            </div>
                          )}
                          
                          {['enticer', 'ferectoi', 'gorehound'].includes(tree.tree_id) && (
                            <div className="mt-2 p-2 bg-yellow-600 bg-opacity-20 rounded border border-yellow-500">
                              <p className="text-xs text-yellow-300">
                                ⚠️ <strong>Mutation:</strong> Learning powers from this tree (if not innate) grants Mutations.
                              </p>
                            </div>
                          )}                            {['enticer', 'ferectori', 'gorehound'].includes(tree.tree_id) && (
                              <div className="mt-2 p-2 bg-yellow-600 bg-opacity-20 rounded border border-yellow-500">
                                <p className="text-xs text-yellow-300">
                                  ⚠️ <strong>Mutation:</strong> Learning powers from this tree (if not innate) grants Mutations.
                                </p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Tree:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 1 ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 1
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length === 0 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select one Fomori tree to continue.
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      👹 <strong>Bane Possession:</strong> Claimed Fomori are possessed by Bane spirits of the Wyrm. Your chosen manifestation is your innate tree, but you can learn powers from other Fomori trees at corrupt prices (same as innate cost) if taught by another Fomori. Non-chosen Fomori trees are considered "corrupt trees."
                    </p>
                  </div>
                </div>
              )}
              
              {/* Claimed Gorgon Tree Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_gorgon' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Gorgon Tree</h4>
                  <p className="text-gray-400 mb-2">As a Claimed Gorgon, you must take the Gorgon manifestation that represents your connection to dream and reality. This will be your only innate power tree. You also possess Frail as an innate power.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['gorgon'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isSelected) {
                                // Deselect tree
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: []
                                });
                              } else {
                                // Select tree (only one allowed)
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: [tree.tree_id]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-purple-500 bg-purple-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Tree:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 1 ? 'text-purple-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 1
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length === 0 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select the Gorgon tree to continue.
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-purple-600 text-purple-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-purple-600 bg-opacity-20 rounded-lg border border-purple-500">
                    <p className="text-sm text-purple-300">
                      👁️ <strong>Dream Reality:</strong> Claimed Gorgons bridge the gap between dream and reality. You can only ever learn powers from the Gorgon manifestation and cannot access other supernatural abilities.
                    </p>
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      💔 <strong>Innate Frailty:</strong> Claimed Gorgons also possess Frail as an innate power, representing their fragile connection between dream and reality.
                    </p>
                  </div>
                </div>
              )}

              {/* Clan Selection for Ghouls */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Optional: Clan Selection</h4>
                  <p className="text-gray-400 mb-3">
                    As a ghoul, you may choose to be associated with a specific vampire clan. This grants you additional 
                    knowledge about that clan but may come with restrictions if the clan has special requirements.
                  </p>
                  
                  <div className="grid md:grid-cols-3 gap-2 mb-3">
                    {/* None option */}
                    <button
                      onClick={() => setNewCharacter({...newCharacter, selectedClan: null})}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        !newCharacter.selectedClan
                          ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                          : 'border-gray-600 hover:border-gray-400'
                      }`}
                    >
                      <h5 className="font-bold">No Clan</h5>
                      <p className="text-sm text-gray-400">Independent ghoul</p>
                    </button>
                    
                    {/* Clan options */}
                    {gameData.subfactions
                      .filter(sub => sub.faction_id === 'vampire' && sub.type === 'clan' && !ST_ONLY_SUBFACTIONS.has(sub.subfaction_id))
                      .map(clan => (
                        <button
                          key={clan.subfaction_id}
                          onClick={() => setNewCharacter({...newCharacter, selectedClan: clan.subfaction_id})}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            newCharacter.selectedClan === clan.subfaction_id
                              ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                              : 'border-gray-600 hover:border-gray-400'
                          }`}
                        >
                          <h5 className="font-bold">{clan.subfaction_name}</h5>
                          {clan.restrictions && (
                            <p className="text-sm text-yellow-400">{clan.restrictions}</p>
                          )}
                        </button>
                      ))}
                  </div>
                  
                  <div className="p-3 bg-green-600 bg-opacity-20 rounded-lg border border-green-500">
                    <p className="text-sm text-green-300">
                      💡 <strong>Benefits:</strong> You automatically receive Vampire Lore for free. If you select a clan, 
                      you also receive that clan's lore for free. These represent the knowledge you'd naturally gain 
                      from your vampiric master and their lineage.
                    </p>
                  </div>
                </div>
              )}
              {/* Claimed Status Selection - appears after selecting certain human subfactions */}
              {newCharacter.faction === 'human' && 
               ['sorcerer', 'ghoul', 'kinfolk', 'commoner', 'faithful'].includes(newCharacter.subfaction) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Optional: Claimed Status</h4>
                  <p className="text-gray-400 mb-3">
                    Has your character been claimed or transformed by otherworldly supernatural forces? This creates dual heritage 
                    characters who retain their original nature while gaining additional supernatural abilities. <strong>This is entirely optional.</strong>
                  </p>
                  <div className="mb-4 p-3 bg-gray-700 bg-opacity-50 rounded-lg border-l-4 border-blue-500">
                    <p className="text-sm text-gray-300">
                      <strong>How it works:</strong> You select your primary subfaction first (Sorcerer, Ghoul, etc.), then optionally add 
                      a claimed status. Your character gains access to <strong>both</strong> power sets at innate costs, creating unique 
                      combinations like "Former Sorcerer claimed by Gorgon" or "Ghoul possessed by Fomori Bane."
                    </p>
                  </div>
                  
                  <div className="grid md:grid-cols-1 lg:grid-cols-3 gap-3">
                    {/* No Claimed Status Option */}
                    <button
                      onClick={() => {
                        setNewCharacter({
                          ...newCharacter,
                          claimedStatus: null,
                          claimedInnateTreeIds: [],
                          selectedFomoriTree: null
                        });
                      }}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        !newCharacter.claimedStatus
                          ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                          : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-bold text-lg">No Claimed Status</h5>
                        {!newCharacter.claimedStatus && (
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-sm">✓</span>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-300">
                        Remain as a pure {formatDisplayText(newCharacter.subfaction)} without additional supernatural influences.
                      </p>
                    </button>

                    {/* Claimed by Gorgon Option */}
                    <button
                      onClick={() => {
                        setNewCharacter({
                          ...newCharacter,
                          claimedStatus: 'gorgon',
                          claimedInnateTreeIds: ['gorgon'], // Automatically add gorgon tree
                          selectedFomoriTree: null
                        });
                      }}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        newCharacter.claimedStatus === 'gorgon'
                          ? 'border-purple-500 bg-purple-500 bg-opacity-20'
                          : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-bold text-lg">🐍 Claimed by Gorgon</h5>
                        {newCharacter.claimedStatus === 'gorgon' && (
                          <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-sm">✓</span>
                          </div>
                        )}
                      </div>
                      <div className="mb-2 p-2 bg-purple-900 bg-opacity-30 rounded border border-purple-700">
                        <p className="text-xs text-purple-200">
                          <strong>📋 Character Type:</strong> Former {formatDisplayText(newCharacter.subfaction)} claimed by Gorgon
                        </p>
                      </div>
                      <p className="text-sm text-gray-300 mb-2">
                        <strong>Ancient Curse:</strong> Your character has been touched by the ancient power of the Gorgons, 
                        gaining supernatural abilities but also carrying their curse of fragility.
                      </p>
                      <div className="text-xs text-purple-200 bg-purple-900 bg-opacity-30 p-2 rounded mb-2">
                        <strong>Powers Gained:</strong> Gorgon tree at innate costs (3/6/9 XP)<br/>
                        • <strong>Level 1:</strong> Hallucination - Create false sensory experiences<br/>
                        • <strong>Level 2:</strong> Dreamshape - Manipulate dreams and nightmares<br/>
                        • <strong>Level 3:</strong> Gauntlet Walk/Umbra Sight - Move between worlds<br/>
                        <strong>Fundamental Power:</strong> Frail (automatic)
                      </div>
                      <p className="text-xs text-gray-400">
                        Perfect for characters who were cursed, touched by ancient magic, or encountered Gorgon artifacts.
                      </p>
                      <div className="mt-2 p-2 bg-blue-800 bg-opacity-30 rounded border border-blue-600">
                        <p className="text-xs text-blue-200">
                          💡 <strong>Dual Heritage:</strong> You keep all your {formatDisplayText(newCharacter.subfaction)} abilities AND gain Gorgon powers, both at innate costs.
                        </p>
                      </div>
                    </button>

                    {/* Claimed by Fomori Option */}
                    <button
                      onClick={() => {
                        setNewCharacter({
                          ...newCharacter,
                          claimedStatus: 'fomori',
                          claimedInnateTreeIds: [], // Will be selected in next step
                          selectedFomoriTree: null
                        });
                      }}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        newCharacter.claimedStatus === 'fomori'
                          ? 'border-red-500 bg-red-500 bg-opacity-20'
                          : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-bold text-lg">👹 Claimed by Fomori</h5>
                        {newCharacter.claimedStatus === 'fomori' && (
                          <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-sm">✓</span>
                          </div>
                        )}
                      </div>
                      <div className="mb-2 p-2 bg-red-900 bg-opacity-30 rounded border border-red-700">
                        <p className="text-xs text-red-200">
                          <strong>📋 Character Type:</strong> Former {formatDisplayText(newCharacter.subfaction)} possessed by Fomori Bane
                        </p>
                      </div>
                      <p className="text-sm text-gray-300 mb-2">
                        <strong>Bane Possession:</strong> Your character has been possessed by a Wyrm spirit (Bane), 
                        gaining supernatural powers but potentially losing some of their humanity in the process.
                      </p>
                      <div className="text-xs text-red-200 bg-red-900 bg-opacity-30 p-2 rounded mb-2">
                        <strong>Choose Your Bane Type:</strong> Select which spirit possesses you<br/>
                        • <strong>Enticer:</strong> Temptation and corruption powers<br/>
                        • <strong>Ferectori:</strong> Fear and intimidation abilities<br/>
                        • <strong>Gorehound:</strong> Violence and brutality powers<br/>
                        • <strong>Toad:</strong> Poison and transformation abilities<br/>
                        <em>All trees cost innate rates (3/6/9 XP)</em>
                      </div>
                      <p className="text-xs text-gray-400">
                        Perfect for characters who were corrupted, made deals with dark forces, or fell to the Wyrm's influence.
                      </p>
                      <div className="mt-2 p-2 bg-blue-800 bg-opacity-30 rounded border border-blue-600">
                        <p className="text-xs text-blue-200">
                          💡 <strong>Dual Heritage:</strong> You keep all your {formatDisplayText(newCharacter.subfaction)} abilities AND gain your selected Bane powers, both at innate costs.
                        </p>
                      </div>
                    </button>
                  </div>
                  
                  <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Claimed Status:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.claimedStatus ? 'text-blue-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.claimedStatus ? 
                          newCharacter.claimedStatus.charAt(0).toUpperCase() + newCharacter.claimedStatus.slice(1) : 'None'
                        }
                      </span>
                    </div>
                    
                    {newCharacter.claimedStatus && (
                      <div className="mt-2">
                        <span className={`px-2 py-1 rounded text-sm capitalize ${
                          newCharacter.claimedStatus === 'gorgon' ? 'bg-purple-600 text-purple-100' : 'bg-red-600 text-red-100'
                        }`}>
                          Claimed by {newCharacter.claimedStatus}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-blue-600 bg-opacity-20 rounded-lg border border-blue-500">
                    <p className="text-sm text-blue-300">
                      💡 <strong>Dual Heritage:</strong> If you select a claimed status, you'll have access to both your original 
                      subfaction powers AND the claimed powers, both at innate costs. This makes for very versatile but complex characters.
                    </p>
                  </div>
                </div>
              )}

              {/* Fomori Tree Selection - only if claimed by fomori */}
              {newCharacter.faction === 'human' && newCharacter.claimedStatus === 'fomori' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Fomori Bane Manifestation</h4>
                  <p className="text-gray-400 mb-3">
                    Choose which type of Bane spirit has possessed your character. Each Bane grants different supernatural abilities 
                    reflecting their nature and domain of corruption.
                  </p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-3">
                    {gameData.powerTrees
                      .filter(tree => ['enticer', 'ferectori', 'gorehound', 'toad'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.selectedFomoriTree === tree.tree_id;
                        
                        // Define descriptions for each Bane type
                        const baneDescriptions = {
                          enticer: "Masters of temptation and seduction, Enticing Banes corrupt through desire and manipulation.",
                          ferectori: "Fear incarnate, Ferectori Banes spread terror and intimidation wherever they go.",
                          gorehound: "Violent and brutal, Gorehound Banes revel in carnage and physical destruction.",
                          toad: "Toxic and mutating, Toad Banes corrupt through poison and grotesque transformation."
                        };
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              setNewCharacter({
                                ...newCharacter,
                                selectedFomoriTree: tree.tree_id,
                                claimedInnateTreeIds: [tree.tree_id]
                              });
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-red-500 bg-red-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            <p className="text-xs text-gray-300 mb-3 italic">
                              {baneDescriptions[tree.tree_id]}
                            </p>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                            
                            {tree.tree_id === 'toad' && (
                              <div className="mt-2 p-2 bg-yellow-600 bg-opacity-20 rounded border border-yellow-500">
                                <p className="text-xs text-yellow-300">
                                  ⚠️ <strong>Mutation:</strong> Learning any power from this tree grants mutations.
                                </p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Bane:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.selectedFomoriTree ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.selectedFomoriTree ? 
                          gameData.powerTrees.find(t => t.tree_id === newCharacter.selectedFomoriTree)?.tree_name || 'Unknown' : 'None'
                        }
                      </span>
                    </div>
                    
                    {!newCharacter.selectedFomoriTree && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select a Bane manifestation to continue.
                      </p>
                    )}
                    
                    {newCharacter.selectedFomoriTree && (
                      <div className="mt-2">
                        <span className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm capitalize">
                          {gameData.powerTrees.find(t => t.tree_id === newCharacter.selectedFomoriTree)?.tree_name}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      � <strong>Bane Possession:</strong> The selected Bane manifestation will be added to your innate power trees, 
                      allowing you to learn its powers at innate costs (3/6/9 XP) alongside your original {formatDisplayText(newCharacter.subfaction)} abilities.
                    </p>
                  </div>
                </div>
              )}
              
              {/* Commoner Talent Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'commoner' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Commoner Talent</h4>
                  <p className="text-gray-400 mb-2">As a Commoner, choose one talent tree that represents your natural abilities. This will be your innate power tree, and you can learn other talent trees during advancement.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => ['brash', 'brawny', 'inquisitive', 'sturdy'].includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.innateTreeIds.includes(tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isSelected) {
                                // Deselect tree
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: []
                                });
                              } else {
                                // Select tree (only one allowed)
                                setNewCharacter({
                                  ...newCharacter,
                                  innateTreeIds: [tree.tree_id]
                                });
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-green-500 bg-green-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {tree.level1_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 1:</p>
                                <p className="text-sm">{tree.level1_powers}</p>
                              </div>
                            )}
                            
                            {tree.level2_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 2:</p>
                                <p className="text-sm">{tree.level2_powers}</p>
                              </div>
                            )}
                            
                            {tree.level3_powers && (
                              <div className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level 3:</p>
                                <p className="text-sm">{tree.level3_powers}</p>
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Talent:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.innateTreeIds.length === 1 ? 'text-green-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.innateTreeIds.length} / 1
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length === 0 && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select one talent tree to continue.
                      </p>
                    )}
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-green-600 text-green-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-green-600 bg-opacity-20 rounded-lg border border-green-500">
                    <p className="text-sm text-green-300">
                      💪 <strong>Natural Talents:</strong> Commoners have innate human talents that can be developed. You can learn other talent trees during advancement at standard costs.
                    </p>
                  </div>
                </div>
              )}
              
              {/* Gifted Kinfolk Tribal Selection */}
              {newCharacter.faction === 'human' && newCharacter.subfaction === 'kinfolk' && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Tribal Gift</h4>
                  <p className="text-gray-400 mb-2">As Gifted Kinfolk, you have access to Homid gifts (already included) and may choose one tribal gift tree from any Garou tribe or Fera. Sorcerer powers are not available to Kinfolk.</p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {gameData.subfactions
                      .filter(tribe => {
                        // Only allow genuine shifter tribes and fera, exclude sorcerer or other human subfactions
                        return tribe.faction_id === 'shifter' && 
                               (tribe.type === 'tribe' || tribe.type === 'fera' || 
                                tribe.subfaction_id === 'black_spiral_dancer' || 
                                tribe.subfaction_id === 'fallen_fera') &&
                               tribe.subfaction_id !== 'sorcerer'; // Explicitly exclude sorcerer
                      })
                      .map(tribe => {
                        // Special handling for Wyrm-corrupted subfactions
                        if (tribe.subfaction_id === 'black_spiral_dancer' || tribe.subfaction_id === 'fallen_fera') {
                          // These subfactions offer choice of Wyrm gifts instead of a single tribal tree
                          const wyrmGifts = ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'];
                          const selectedWyrmGift = newCharacter.innateTreeIds.find(treeId => wyrmGifts.includes(treeId));
                          
                          return (
                            <div key={tribe.subfaction_id} className="space-y-2">
                              <h5 className="font-bold text-lg capitalize text-red-300 mb-2">{tribe.subfaction_name}</h5>
                              <p className="text-sm text-red-400 mb-2">Choose one Wyrm gift from this corrupted lineage:</p>
                              
                              <div className="grid grid-cols-1 gap-2">
                                {wyrmGifts.map(wyrmTreeId => {
                                  const wyrmTree = gameData.powerTrees.find(tree => tree.tree_id === wyrmTreeId);
                                  const isSelected = newCharacter.innateTreeIds.includes(wyrmTreeId);
                                  
                                  if (!wyrmTree) return null;
                                  
                                  return (
                                    <button
                                      key={`${tribe.subfaction_id}_${wyrmTreeId}`}
                                      onClick={() => {
                                        // Remove any existing Wyrm gifts and add this one (or remove if already selected)
                                        let newInnateTreeIds = newCharacter.innateTreeIds.filter(id => !wyrmGifts.includes(id));
                                        newInnateTreeIds = ['homid']; // Always keep homid for kinfolk
                                        
                                        if (!isSelected) {
                                          newInnateTreeIds.push(wyrmTreeId);
                                        }
                                        
                                        setNewCharacter({
                                          ...newCharacter,
                                          innateTreeIds: newInnateTreeIds
                                        });
                                      }}
                                      className={`p-2 rounded border text-left text-sm ${
                                        isSelected
                                          ? 'border-red-500 bg-red-500 bg-opacity-20 text-red-300'
                                          : 'border-red-800 hover:border-red-600 bg-red-900 bg-opacity-10 text-gray-300 hover:text-red-300'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="capitalize font-medium">{wyrmTree.tree_name}</span>
                                        {isSelected && (
                                          <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                                            <span className="text-white text-xs">✓</span>
                                          </div>
                                        )}
                                      </div>
                                      {wyrmTree.level1_powers && (
                                        <p className="text-xs text-gray-400 mt-1">{wyrmTree.level1_powers}</p>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                              
                              {selectedWyrmGift && (
                                <div className="mt-2 p-2 bg-red-600 bg-opacity-20 rounded border border-red-500">
                                  <p className="text-xs text-red-300">
                                    ⚠️ <strong>Corrupted Lineage:</strong> This Kinfolk bloodline has been tainted by the Wyrm.
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        }
                        
                        // Normal tribal gift handling for regular tribes/fera
                        const tribalTreeId = tribe.innate_trees; // The tribal gift tree
                        const tribalTree = gameData.powerTrees.find(tree => tree.tree_id === tribalTreeId);
                        const isSelected = newCharacter.innateTreeIds.includes(tribalTreeId);
                        
                        // Additional safety check: skip if tree is somehow sorcerer-related
                        if (!tribalTree || tribalTree.faction === 'sorcerer' || tribalTreeId.includes('sorcerer')) {
                          return null;
                        }
                        
                        return (
                          <button
                            key={tribe.subfaction_id}
                            onClick={() => {
                              const updated = handleKinfolkTribalSelection(newCharacter, isSelected ? null : tribalTreeId);
                              setNewCharacter(updated);
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-green-500 bg-green-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400'
                            }`}
                            disabled={tribe.subfaction_id === 'red_talon'}
                          >
                            <h5 className="font-bold text-lg capitalize mb-2">{tribe.subfaction_name}</h5>
                            {tribe.restrictions && (
                              <p className="text-sm text-yellow-400 mb-2">{tribe.restrictions}</p>
                            )}
                            {tribalTree && (
                              <div className="mt-3 border-t border-gray-700 pt-3">
                                <p className="text-sm text-green-400 mb-1">Tribal Gifts:</p>
                                {tribalTree.level1_powers && (
                                  <div className="mb-2">
                                    <p className="text-xs text-gray-400 mb-1">Level 1:</p>
                                    <p className="text-xs">{tribalTree.level1_powers}</p>
                                  </div>
                                )}
                                {tribalTree.level2_powers && (
                                  <div className="mb-2">
                                    <p className="text-xs text-gray-400 mb-1">Level 2:</p>
                                    <p className="text-xs">{tribalTree.level2_powers}</p>
                                  </div>
                                )}
                                {tribalTree.level3_powers && (
                                  <div>
                                    <p className="text-xs text-gray-400 mb-1">Level 3:</p>
                                    <p className="text-xs">{tribalTree.level3_powers}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Trees:</span>
                      <span className="text-sm font-medium text-green-400">
                        Homid (innate) {newCharacter.innateTreeIds.length > 1 ? '+ 1 Tribal' : ''}
                      </span>
                    </div>
                    
                    {newCharacter.innateTreeIds.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-2 py-1 bg-green-600 text-green-100 rounded text-sm capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                    
                    <p className="text-xs text-gray-400 mt-2">
                      Note: You can deselect your tribal choice to have only Homid gifts, or select a different tribe.
                    </p>
                  </div>
                </div>
              )}

              {/* Shifter Breed Selection */}
              {newCharacter.faction === 'shifter' && newCharacter.subfaction && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Breed</h4>
                  <p className="text-gray-400 mb-2">Choose your character's breed - their born form.</p>
                  {newCharacter.breed && !isBreedAvailableForTribe(newCharacter.subfaction, newCharacter.breed) && (
                    <p className="text-red-400 text-sm mb-2">Choose a breed available to your selected tribe before continuing.</p>
                  )}
                  
                  <div className="grid md:grid-cols-3 gap-2">
                    {gameData.powerTrees
                      .filter(tree => (isAnanasi2026(newCharacter) ? ANANASI_2026.breeds : isBastet2026(newCharacter) ? BASTET_2026.breeds : isGrondr2026(newCharacter) ? GRONDR_2026.breeds : isGurahl2026(newCharacter) ? GURAHL_2026.breeds : isRatkin2026(newCharacter) ? RATKIN_2026.breeds : isCorax2026(newCharacter) ? CORAX_2026.breeds : ['homid', 'lupus', 'natus']).includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.breed === tree.tree_id;
                        const isAvailable = isBreedAvailableForTribe(newCharacter.subfaction, tree.tree_id);
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              if (isAvailable) {
                                const updated = handleBreedSelection(newCharacter, tree.tree_id);
                                setNewCharacter(updated);
                              }
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-green-500 bg-green-500 bg-opacity-20'
                                : isAvailable
                                  ? 'border-gray-600 hover:border-gray-400 cursor-pointer'
                                  : 'border-gray-700 opacity-50 cursor-not-allowed'
                            }`}
                            disabled={!isAvailable}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {[1, 2, 3].map(level => {
                              const powers = tree[`level${level}_powers`];
                              return powers ? (
                                <div key={level} className="mt-2">
                                  <p className="text-sm text-gray-400 mb-1">Level {level}:</p>
                                  <p className="text-sm">{powers.replace(/\|/g, ', ')}</p>
                                </div>
                              ) : null;
                            })}
                            
                            {!isAvailable && (
                              <p className="text-sm text-red-400 mt-2">Not available for this tribe</p>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Shifter Auspice Selection */}
              {newCharacter.faction === 'shifter' && newCharacter.subfaction && !isGrondr2026(newCharacter) && !(isRatkin2026(newCharacter) && !['1', '2', '3', '4'].includes(String(newCharacter.rank))) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">{isAnanasi2026(newCharacter) ? 'Select Ananasi Faction' : isBastet2026(newCharacter) ? 'Select Pryio' : 'Select Auspice'}</h4>
                  {!isAnanasi2026(newCharacter) && !isBastet2026(newCharacter) && <p className="text-gray-400 mb-2">Choose your character's auspice - their role and moon phase.</p>}
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-2">
                    {gameData.powerTrees
                      .filter(tree => (isAnanasi2026(newCharacter) ? ANANASI_2026.roles : isBastet2026(newCharacter) ? BASTET_2026.roles : isGurahl2026(newCharacter) ? GURAHL_2026.auspices : isRatkin2026(newCharacter) ? RATKIN_2026.aspects : isCorax2026(newCharacter) ? CORAX_2026.solarPhases : ['ragabash', 'theurge', 'philodox', 'galliard', 'ahroun']).includes(tree.tree_id))
                      .map(tree => {
                        const isSelected = newCharacter.auspice === tree.tree_id;
                        
                        return (
                          <button
                            key={tree.tree_id}
                            onClick={() => {
                              const updated = handleAuspiceSelection(newCharacter, tree.tree_id);
                              setNewCharacter(updated);
                            }}
                            className={`p-3 rounded-lg border-2 transition-all text-left ${
                              isSelected
                                ? 'border-blue-500 bg-blue-500 bg-opacity-20'
                                : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                              {isSelected && (
                                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {[1, 2, 3].map(level => {
                              const powers = tree[`level${level}_powers`];
                              return powers ? (
                                <div key={level} className="mt-2">
                                  <p className="text-sm text-gray-400 mb-1">Level {level}:</p>
                                  <p className="text-sm">{powers.replace(/\|/g, ', ')}</p>
                                </div>
                              ) : null;
                            })}
                            {isBastet2026(newCharacter) && BASTET_2026.roleFundamentals[tree.tree_id] && (
                              <p className="text-sm text-green-400 mt-2">Fundamentals: {BASTET_2026.roleFundamentals[tree.tree_id].join(', ')}</p>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {isRatkin2026(newCharacter) && ['1', '2', '3', '4'].includes(String(newCharacter.rank)) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Children of Rat</h4>
                  <p className="text-gray-400 mb-3">The tribe gift is innate for Rakka and higher ranks. Pups receive only their breed gift.</p>
                  {[gameData.powerTrees.find(tree => tree.tree_id === 'children_of_rat')].filter(Boolean).map(tree => (
                    <div key={tree.tree_id} className="p-4 rounded-lg border-2 border-green-500 bg-green-500 bg-opacity-20">
                      {[1, 2, 3].map(level => {
                        const powers = tree[`level${level}_powers`];
                        return powers ? (
                          <div key={level} className="mt-2">
                            <p className="text-sm text-gray-400 mb-1">Level {level}:</p>
                            <p className="text-sm">{powers.replace(/\|/g, ', ')}</p>
                          </div>
                        ) : null;
                      })}
                    </div>
                  ))}
                </div>
              )}

              {isRatkin2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2 text-red-400">Mandatory Derangement</h4>
                  <p className="text-gray-400 mb-3">All Ratkin must select one derangement.</p>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {['Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism', 'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion', 'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'].map(derangement => {
                      const isSelected = newCharacter.selfNerfs?.some(nerf => nerf.name === `Deranged - ${derangement}` && nerf.source === 'ratkin');
                      return (
                        <button
                          key={derangement}
                          type="button"
                          onClick={() => {
                            const filtered = (newCharacter.selfNerfs || []).filter(nerf => nerf.source !== 'ratkin');
                            setNewCharacter({
                              ...newCharacter,
                              selfNerfs: isSelected ? filtered : [...filtered, { id: Date.now(), name: `Deranged - ${derangement}`, description: `Character has the Deranged flaw, specifically manifesting as ${derangement}.`, type: 'derangement', category: 'Deranged', source: 'ratkin' }]
                            });
                          }}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${isSelected ? 'border-red-500 bg-red-500 bg-opacity-20' : 'border-gray-600 hover:border-red-400'}`}
                        >
                          <div className="flex items-center justify-between"><h5 className="font-bold">{derangement}</h5>{isSelected && <span className="text-red-300">✓</span>}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isCorax2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Archetype</h4>
                  <p className="text-gray-400 mb-3">Corax archetypes replace tribes and are their innate gift tree.</p>
                  <div className="grid md:grid-cols-2 gap-3">
                    {Object.entries(CORAX_2026.archetypes).map(([archetypeId, archetype]) => {
                      const tree = gameData.powerTrees.find(powerTree => powerTree.tree_id === archetype.tree);
                      if (!tree) return null;
                      const isSelected = newCharacter.coraxArchetype === archetypeId;
                      return (
                        <button key={archetypeId} type="button" onClick={() => setNewCharacter(updateCoraxInnateTrees({ ...newCharacter, coraxArchetype: archetypeId }))}
                          className={`p-4 rounded-lg border-2 transition-all text-left ${isSelected ? 'border-green-500 bg-green-500 bg-opacity-20' : 'border-gray-600 hover:border-green-400'}`}>
                          <div className="flex items-center justify-between mb-2"><h5 className="font-bold text-lg">{archetype.name}</h5>{isSelected && <span className="text-green-300">✓</span>}</div>
                          {[1, 2, 3].map(level => {
                            const powers = tree[`level${level}_powers`];
                            return powers ? <div key={level} className="mt-2"><p className="text-sm text-gray-400 mb-1">Level {level}:</p><p className="text-sm">{powers.replace(/\|/g, ', ')}</p></div> : null;
                          })}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isGurahl2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Tribe</h4>
                  <p className="text-gray-400 mb-3">Choose the Gurahl tribe whose gift is innate.</p>
                  <div className="grid md:grid-cols-2 gap-3">
                    {Object.entries(GURAHL_2026.tribes).map(([tribeId, tribe]) => {
                      const tree = gameData.powerTrees.find(powerTree => powerTree.tree_id === tribe.tree);
                      if (!tree) return null;
                      const isSelected = newCharacter.gurahlTribe === tribeId;
                      return (
                        <button
                          key={tribeId}
                          type="button"
                          onClick={() => setNewCharacter(updateGurahlInnateTrees({ ...newCharacter, gurahlTribe: tribeId }))}
                          className={`p-4 rounded-lg border-2 transition-all text-left ${isSelected ? 'border-green-500 bg-green-500 bg-opacity-20' : 'border-gray-600 hover:border-green-400'}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg">{tribe.name}</h5>
                            {isSelected && <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center"><span className="text-white text-sm">✓</span></div>}
                          </div>
                          {[1, 2, 3].map(level => {
                            const powers = tree[`level${level}_powers`];
                            return powers ? (
                              <div key={level} className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level {level}:</p>
                                <p className="text-sm">{powers.replace(/\|/g, ', ')}</p>
                              </div>
                            ) : null;
                          })}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isAnanasi2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <label htmlFor="ananasi-aspect" className="block text-xl font-bold mb-2">Select Aspect</label>
                  <select id="ananasi-aspect" value={newCharacter.ananasiAspect || ''}
                    onChange={event => setNewCharacter(updateAnanasiInnateTrees({ ...newCharacter, ananasiAspect: event.target.value }))}
                    className="bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white">
                    <option value="">Select aspect</option>
                    {ANANASI_2026.aspects.map(id => <option key={id} value={id}>{gameData.powerTrees.find(tree => tree.tree_id === id)?.tree_name}</option>)}
                  </select>
                  {ANANASI_2026.purposes[newCharacter.ananasiAspect]?.[newCharacter.auspice] && (
                    <p className="text-sm mt-2">Purpose: {ANANASI_2026.purposes[newCharacter.ananasiAspect][newCharacter.auspice]}</p>
                  )}
                  <label htmlFor="ananasi-patron" className="block text-sm font-medium mt-3 mb-1">Patron</label>
                  <input id="ananasi-patron" value={newCharacter.patron || ''} onChange={event => setNewCharacter({ ...newCharacter, patron: event.target.value })}
                    className="bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white" />
                </div>
              )}

              {isGrondr2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Innate Bane Charm</h4>
                  <p className="text-gray-400 mb-3">Choose one Bane Charm as your innate Wyrm gift.</p>
                  <div className="grid md:grid-cols-2 gap-3">
                    {GRONDR_2026.baneTrees.map(treeId => {
                      const tree = gameData.powerTrees.find(powerTree => powerTree.tree_id === treeId);
                      if (!tree) return null;
                      const isSelected = newCharacter.grondrBaneTree === treeId;
                      return (
                        <button
                          key={treeId}
                          type="button"
                          onClick={() => {
                            if (isSelected) return;
                            const previousTree = newCharacter.grondrBaneTree;
                            const previousPowers = newCharacter.powers?.[previousTree];
                            if (previousTree !== treeId && previousPowers && Object.values(previousPowers).some(Boolean) &&
                                !window.confirm('Changing the innate Bane charm removes its selected starting gifts. Continue?')) return;
                            const powers = { ...newCharacter.powers };
                            if (previousTree && previousTree !== treeId) delete powers[previousTree];
                            setNewCharacter(updateGrondrInnateTrees({ ...newCharacter, grondrBaneTree: treeId, powers }));
                          }}
                          className={`p-4 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-green-500 bg-green-500 bg-opacity-20'
                              : 'border-gray-600 hover:border-green-400 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg capitalize">{tree.tree_name} (Bane Charm)</h5>
                            {isSelected && (
                              <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            )}
                          </div>
                          {[1, 2, 3].map(level => {
                            const powers = tree[`level${level}_powers`];
                            return powers ? (
                              <div key={level} className="mt-2">
                                <p className="text-sm text-gray-400 mb-1">Level {level}:</p>
                                <p className="text-sm">{powers.replace(/\|/g, ', ')}</p>
                              </div>
                            ) : null;
                          })}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm text-gray-400 mt-3">The selected Bane Charm is not corrupt and may be used while tainted or untainted. Other Wyrm trees remain corrupt.</p>
                </div>
              )}

              {isBastet2026(newCharacter) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-lg font-bold mb-2">Yava</h4>
                  {getBastetYava(newCharacter).map((yava, index) => <p key={index} className="text-sm mb-1">{index + 1}. {yava.description}</p>)}
                  {BASTET_2026.tribes[newCharacter.subfaction]?.advantage && <p className="text-sm mt-2">{BASTET_2026.tribes[newCharacter.subfaction].advantage}</p>}
                  <fieldset>
                    <legend className="text-lg font-bold mb-2">Previous Pryio</legend>
                    {BASTET_2026.roles.filter(id => id !== newCharacter.auspice).map(id => (
                      <label key={id} className="flex items-center gap-2 mb-2">
                        <input type="checkbox" checked={(newCharacter.previousBastetPryios || []).includes(id)}
                          onChange={event => setNewCharacter({ ...newCharacter, previousBastetPryios: event.target.checked
                            ? [...(newCharacter.previousBastetPryios || []), id]
                            : (newCharacter.previousBastetPryios || []).filter(previous => previous !== id) })} />
                        {gameData.powerTrees.find(tree => tree.tree_id === id)?.tree_name}
                      </label>
                    ))}
                  </fieldset>
                  {newCharacter.subfaction === 'bubasti' && (
                    <label className="flex items-center gap-2 mt-3">
                      <input type="checkbox" checked={!!newCharacter.bastetSenateLore} onChange={event => setNewCharacter({ ...newCharacter, bastetSenateLore: event.target.checked })} />
                      The Senate Lore
                    </label>
                  )}
                </div>
              )}

              {/* Shifter Selection Summary */}
              {newCharacter.faction === 'shifter' && newCharacter.subfaction && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Shifter Summary</h4>
                  
                  <div className="grid md:grid-cols-3 gap-2">
                    <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">{isGrondr2026(newCharacter) ? 'Changing Breed:' : 'Tribe:'}</span>
                      <span className="float-right font-medium capitalize">{
                        isGrondr2026(newCharacter) ? 'Grondr' : formatDisplayText(gameData.subfactions.find(sf => sf.subfaction_id === newCharacter.subfaction)?.subfaction_name) || 'None'
                      }</span>
                    </div>
                    <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">Breed:</span>
                      <span className="float-right font-medium capitalize">{gameData.powerTrees.find(tree => tree.tree_id === newCharacter.breed)?.tree_name || formatDisplayText(newCharacter.breed) || 'None'}</span>
                    </div>
                    <div className="p-3 bg-gray-700 bg-opacity-50 rounded">
                      <span className="text-gray-400">{isAnanasi2026(newCharacter) ? 'Faction:' : isBastet2026(newCharacter) ? 'Pryio:' : isGrondr2026(newCharacter) ? 'Bane:' : 'Auspice:'}</span>
                      <span className="float-right font-medium capitalize">{gameData.powerTrees.find(tree => tree.tree_id === (isGrondr2026(newCharacter) ? newCharacter.grondrBaneTree : newCharacter.auspice))?.tree_name || 'None'}</span>
                    </div>
                  </div>
                  
                  {newCharacter.innateTreeIds.length > 0 && (
                    <div className="mt-3 p-3 border-t border-gray-700">
                      <p className="text-lg font-semibold mb-2 text-green-400">Innate Power Trees:</p>
                      <div className="flex flex-wrap gap-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          return tree ? (
                            <span
                              key={treeId}
                              className="px-3 py-1 bg-green-600 bg-opacity-20 rounded text-base capitalize"
                            >
                              {tree.tree_name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                  
                  {(!newCharacter.breed || (!isRatkin2026(newCharacter) && (isGrondr2026(newCharacter) ? !newCharacter.grondrBaneTree : !newCharacter.auspice)) || (isRatkin2026(newCharacter) && ['1', '2', '3', '4'].includes(String(newCharacter.rank)) && !newCharacter.auspice) || (isAnanasi2026(newCharacter) && !newCharacter.ananasiAspect)) && (
                    <div className="mt-3 p-3 bg-yellow-600 bg-opacity-20 rounded-lg">
                      <p className="text-yellow-400 text-sm">
                        {isAnanasi2026(newCharacter) ? 'Select a breed, faction, and aspect.' : isBastet2026(newCharacter) ? 'Select a breed and Pryio.' : isGrondr2026(newCharacter) ? 'Select a breed and innate Bane tree.' : isCorax2026(newCharacter) ? 'Select a breed, Solar Phase, archetype, and rank to complete your Corax.' : isRatkin2026(newCharacter) ? (String(newCharacter.rank) === '0' ? 'Select a breed and derangement to complete your Ratkin Pup.' : 'Select a breed, Aspect, and derangement to complete your Ratkin.') : 'Please select both breed and auspice to complete your shifter character.'}
                      </p>
                    </div>
                  )}
                </div>
              )}
              
              {/* Wraith Thorn Selection - Final Step */}
              {newCharacter.faction === 'wraith' && newCharacter.shadowArchetype && newCharacter.thornOptions.length > 0 && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2">Select Thorn Option</h4>
                  <p className="text-gray-400 mb-2">Choose one thorn option from your Shadow Archetype. Thorns represent specific ways your Shadow can manifest when it dominates your psyche.</p>
                  
                  <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-2">
                    {newCharacter.thornOptions.map(thorn => {
                      const isSelected = newCharacter.selectedThorn === thorn;
                      
                      return (
                        <button
                          key={thorn}
                          onClick={() => {
                            // Remove any existing thorn power from fundamental powers
                            const updatedFundamentalPowers = newCharacter.fundamentalPowers.filter(
                              power => power !== 'Brutal Strike' && power !== 'Hallucination' && 
                                      power !== 'Despair' && power !== 'Silver Tongue' && 
                                      power !== 'Horrid Reality' && power !== 'Smell Fear' && 
                                      power !== 'Taunt' && power !== 'Sense Confidence' && 
                                      power !== 'True Form' && power !== 'Decay' && 
                                      power !== 'Mimic' && power !== 'Wounding Lies' &&
                                      power !== 'Hero\'s Stand' && power !== 'Mass Taunt' &&
                                      power !== 'Brittle Bones' && power !== 'Frenzy Control' &&
                                      power !== 'Cloak Gathering' && power !== 'Meld' &&
                                      power !== 'Tainted Revive' && power !== 'Paralyze' &&
                                      power !== 'Majesty' && power !== 'Tainted Healing Touch' &&
                                      power !== 'Terror'
                            );
                            
                            console.log('Current fundamental powers:', newCharacter.fundamentalPowers);
                            console.log('Updated fundamental powers after filter:', updatedFundamentalPowers);
                            console.log('Adding thorn:', thorn);
                            
                            // Add the selected thorn to fundamental powers
                            setNewCharacter({
                              ...newCharacter,
                              selectedThorn: thorn,
                              fundamentalPowers: [...updatedFundamentalPowers, thorn]
                            });
                          }}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-orange-500 bg-orange-500 bg-opacity-20'
                              : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg">{thorn}</h5>
                            {isSelected && (
                              <div className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="mt-2">
                            <p className="text-xs text-gray-400 mt-1">
                              {thorn === 'Brutal Strike' && 'Enhances physical attacks with shadow energy, making them more devastating and cruel.'}
                              {thorn === 'Hallucination' && 'Creates terrifying illusions in the minds of others, reflecting their deepest fears.'}
                              {thorn === 'Despair' && 'Drains hope and motivation from others, leaving them feeling hopeless and defeated.'}
                              {thorn === 'Silver Tongue' && 'Grants unnaturally persuasive speech that can turn allies against each other through lies and manipulation.'}
                              {thorn === 'Horrid Reality' && 'Forces others to perceive disturbing truths about their reality, shattering their sense of normalcy and security.'}
                              {thorn === 'Smell Fear' && 'Allows you to sense and feed on the fear of others, becoming stronger as they become more terrified.'}
                              {thorn === 'Taunt' && 'Compels others to act recklessly through psychological manipulation and cutting verbal attacks.'}
                              {thorn === 'Sense Confidence' && 'Reveals the hidden insecurities and weaknesses of others, allowing you to exploit their vulnerabilities.'}
                              {thorn === 'True Form' && 'Forces shapeshifters and disguised beings to reveal their authentic nature, stripping away deceptions.'}
                              {thorn === 'Decay' && 'Rapidly deteriorates objects, structures, and even living tissue through accelerated entropy and corruption.'}
                              {thorn === 'Mimic' && 'Perfectly copies the appearance, voice, and mannerisms of others, allowing for impersonation and deception.'}
                              {thorn === 'Wounding Lies' && 'Inflicts psychological damage through carefully crafted falsehoods that cut deeper than any blade, leaving lasting mental scars.'}
                              {thorn === 'Hero\'s Stand' && 'Grants unwavering determination and supernatural resilience when standing alone against overwhelming odds.'}
                              {thorn === 'Mass Taunt' && 'Compels multiple enemies to focus their attacks on you through irresistible provocations and challenges.'}
                              {thorn === 'Brittle Bones' && 'Causes the bones of enemies to become fragile and prone to fracturing with even minor impacts or stress.'}
                              {thorn === 'Frenzy Control' && 'Triggers uncontrollable rage in others, causing them to lash out violently at friend and foe alike.'}
                              {thorn === 'Cloak Gathering' && 'Allows you to hide in shadows and blend with crowds, becoming nearly invisible to observers.'}
                              {thorn === 'Meld' && 'Enables you to phase through solid objects and merge temporarily with walls, floors, or other surfaces.'}
                              {thorn === 'Tainted Revive' && 'Brings the recently dead back to life, but they return corrupted and twisted by shadow influence.'}
                              {thorn === 'Paralyze' && 'Immobilizes targets completely, rendering them unable to move or take actions while remaining conscious.'}
                              {thorn === 'Majesty' && 'Commands absolute authority and respect, compelling others to obey through supernatural presence and charisma.'}
                              {thorn === 'Tainted Healing Touch' && 'Restores health to others but leaves behind spiritual corruption and shadow taint that grows stronger over time.'}
                              {thorn === 'Terror' && 'Instills overwhelming supernatural fear that can paralyze victims and shatter their resolve to resist.'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="mt-3 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Thorn:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.selectedThorn ? 'text-orange-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.selectedThorn || 'None'}
                      </span>
                    </div>
                    
                    {!newCharacter.selectedThorn && (
                      <p className="text-sm text-yellow-400 mt-2">
                        Please select a thorn option to continue.
                      </p>
                    )}
                    
                    {newCharacter.selectedThorn && (
                      <div className="mt-2">
                        <span className="px-2 py-1 bg-orange-600 text-orange-100 rounded text-sm">
                          {newCharacter.selectedThorn}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-orange-600 bg-opacity-20 rounded-lg border border-orange-500">
                    <p className="text-sm text-orange-300">
                      🌟 <strong>Thorn Power:</strong> Your selected thorn represents a specific manifestation of your Shadow's influence. This ability becomes available when your Shadow dominates or when you voluntarily embrace its darker impulses.
                    </p>
                  </div>
                </div>
              )}

              {/* Mandatory Derangement Selection for Claimed Characters */}
              {(newCharacter.subfaction?.includes('claimed') || newCharacter.claimedStatus) && (
                <div className={`${themeClasses.card} p-5 mt-5`}>
                  <h4 className="text-xl font-bold mb-2 text-red-400">⚠️ Mandatory Derangement Selection</h4>
                  <p className="text-gray-400 mb-3">
                    As a claimed character, you must select one derangement that represents the psychological trauma 
                    of your supernatural possession/transformation. This is a mandatory character limitation.
                  </p>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {[
                      'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                      'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                      'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                    ].map(derangement => {
                      const isSelected = newCharacter.selfNerfs.some(nerf => 
                        nerf.name === `Deranged - ${derangement}` || nerf.name === derangement
                      );
                      
                      return (
                        <button
                          key={derangement}
                          onClick={() => {
                            if (isSelected) {
                              // Remove the derangement
                              setNewCharacter({
                                ...newCharacter,
                                selfNerfs: newCharacter.selfNerfs.filter(nerf => 
                                  nerf.name !== `Deranged - ${derangement}` && nerf.name !== derangement
                                )
                              });
                            } else {
                              // Remove any existing derangement first (only one allowed)
                              const derangementList = [
                                'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
                                'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
                                'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
                              ];
                              const filteredNerfs = newCharacter.selfNerfs.filter(nerf => 
                                !derangementList.includes(nerf.name.replace('Deranged - ', ''))
                              );
                              
                              // Add the new derangement
                              const newNerf = {
                                id: Date.now(),
                                name: `Deranged - ${derangement}`,
                                description: `Character has the Deranged flaw, specifically manifesting as ${derangement}.`,
                                type: 'derangement',
                                category: 'Deranged'
                              };
                              
                              setNewCharacter({
                                ...newCharacter,
                                selfNerfs: [...filteredNerfs, newNerf]
                              });
                            }
                          }}
                          className={`p-3 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-red-500 bg-red-500 bg-opacity-20'
                              : 'border-gray-600 hover:border-gray-400 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-bold text-lg">{derangement}</h5>
                            {isSelected && (
                              <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm">✓</span>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-300">Selected Derangement:</span>
                      <span className={`text-sm font-medium ${
                        newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement') ? 'text-red-400' : 'text-gray-400'
                      }`}>
                        {newCharacter.selfNerfs.find(nerf => nerf.type === 'derangement')?.name.replace('Deranged - ', '') || 'None'}
                      </span>
                    </div>
                    
                    {!newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement') && (
                      <p className="text-sm text-red-400 mt-2">
                        ⚠️ You must select a derangement to continue. This is mandatory for claimed characters.
                      </p>
                    )}
                    
                    {newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement') && (
                      <div className="mt-2">
                        <span className="px-2 py-1 bg-red-600 text-red-100 rounded text-sm">
                          {newCharacter.selfNerfs.find(nerf => nerf.type === 'derangement')?.name.replace('Deranged - ', '')}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                    <p className="text-sm text-red-300">
                      🧠 <strong>Psychological Trauma:</strong> Being claimed by supernatural forces leaves lasting psychological 
                      damage. This derangement represents how your mind copes with the supernatural transformation and possession.
                    </p>
                  </div>
                </div>
              )}

              {/* Shifter Rank Selection */}
              {newCharacter.faction === 'shifter' && newCharacter.subfaction && (
                <div>
                  <h3 className="text-2xl font-bold mb-2">Choose Rank</h3>
                  <p className="text-gray-400 mb-3">Select your character's rank in shifter society.</p>
                  <div className="grid md:grid-cols-3 gap-3">
                    {(isAnanasi2026(newCharacter) ? ANANASI_STARTING_RANKS : isBastet2026(newCharacter) ? BASTET_STARTING_RANKS : isGrondr2026(newCharacter) ? GRONDR_STARTING_RANKS : isGurahl2026(newCharacter) ? GURAHL_STARTING_RANKS : isRatkin2026(newCharacter) ? RATKIN_STARTING_RANKS : isCorax2026(newCharacter) ? CORAX_STARTING_RANKS : !factionChangeCreationMode && GAROU_TRIBES.has(newCharacter.subfaction)
                      ? GAROU_STARTING_RANKS
                      : [...GAROU_STARTING_RANKS, 'elder']).map(rank => (
                      <button
                        key={rank}
                        onClick={() => {
                          const updated = { ...newCharacter, rank };
                          setNewCharacter(isRatkin2026(updated) ? updateRatkinInnateTrees(updated) : isCorax2026(updated) ? updateCoraxInnateTrees(updated) : updated);
                        }}
                        className={`p-3 rounded-lg border-2 transition-all text-center capitalize ${
                          newCharacter.rank === rank
                            ? 'border-purple-500 bg-purple-500 bg-opacity-20 text-purple-300'
                            : 'border-gray-600 hover:border-gray-400 text-gray-300'
                        }`}
                      >
                        <div className="font-semibold">{isAnanasi2026(newCharacter) || isGrondr2026(newCharacter) ? `Rank ${rank}` : isGurahl2026(newCharacter) ? `${GURAHL_2026.ranks[rank]} (Rank ${rank})` : isRatkin2026(newCharacter) ? `${RATKIN_2026.ranks[rank]} (Rank ${rank})` : isCorax2026(newCharacter) ? `${CORAX_2026.ranks[rank]} (Rank ${rank})` : rank}</div>
                        <div className="text-xs text-gray-400 mt-1">
                          {rank === 'cub' && 'Novice'}
                          {rank === 'cliath' && 'Young Adult'}
                          {rank === 'fostern' && 'Full Adult'}
                          {rank === 'adren' && 'Experienced'}
                          {rank === 'athro' && 'Elder'}
                          {rank === 'elder' && 'Ancient'}
                        </div>
                      </button>
                    ))}
                  </div>
                  {!newCharacter.rank && (
                    <p className="text-sm text-red-400 mt-2">
                      ⚠️ You must select a rank to continue.
                    </p>
                  )}
                  {isGrondr2026(newCharacter) && (
                    <div className="mt-3">
                      <label htmlFor="grondr-rank-name" className="block text-sm font-medium mb-1">Rank name (optional)</label>
                      <input id="grondr-rank-name" value={newCharacter.grondrRankName || ''} maxLength={50}
                        onChange={event => setNewCharacter({ ...newCharacter, grondrRankName: event.target.value })}
                        className={themeClasses.input} />
                    </div>
                  )}
                </div>
              )}
            </div>
          );

        case 2: // Skills & Powers
          return (
            <div className="space-y-6">
              <h3 className="text-2xl font-bold mb-2">
                {factionChangeCreationMode ? 'Assign Powers' : 'Assign Skills & Powers'}
              </h3>
              
              <div className={factionChangeCreationMode ? 'space-y-6' : 'grid md:grid-cols-2 gap-5'}>
                {/* Skills Section - Only show for new character creation */}
                {!factionChangeCreationMode && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Skills (3 dots to assign)</h4>
                    <div className="space-y-2">
                      {gameData.skills?.map(skill => {
                        if (!skill || !skill.skill_id) return null;
                        const currentLevel = newCharacter.skills[skill.skill_id] || 0;
                        const canIncrease = currentLevel < 3 && 
                          Object.values(newCharacter.skills).reduce((sum, lvl) => sum + lvl, 0) < 3;
                        
                        return (
                          <div key={skill.skill_id} className="flex items-center justify-between">
                            <div>
                              <span className="font-medium capitalize">{skill.skill_name}</span>
                              {skill.faction_restrictions && (
                                <span className="text-xs text-yellow-400 ml-2">
                                  ({skill.faction_restrictions} only)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  if (currentLevel > 0) {
                                    setNewCharacter({
                                      ...newCharacter,
                                      skills: {
                                        ...newCharacter.skills,
                                        [skill.skill_id]: currentLevel - 1
                                      }
                                    });
                                  }
                                }}
                                className="w-8 h-8 rounded bg-gray-700 hover:bg-gray-600"
                                disabled={currentLevel === 0}
                              >
                                -
                              </button>
                              <span className="w-8 text-center">{currentLevel}</span>
                              <button
                                onClick={() => {
                                  if (canIncrease) {
                                    setNewCharacter({
                                      ...newCharacter,
                                      skills: {
                                        ...newCharacter.skills,
                                        [skill.skill_id]: currentLevel + 1
                                      }
                                    });
                                  }
                                }}
                                className="w-8 h-8 rounded bg-gray-700 hover:bg-gray-600"
                                disabled={!canIncrease}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-3 text-sm text-center">
                      Dots Used: {Object.values(newCharacter.skills).reduce((sum, lvl) => sum + lvl, 0)} / 3
                    </div>
                  </div>
                )}

                {/* Powers Section */}
                {/* Ghoul automatic Potence 1 assignment */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul' && (
                  <div className={`${themeClasses.card} p-3 mb-3`}>
                    <h4 className="font-bold mb-2">✅ Innate Powers (Automatic)</h4>
                    <p className="text-gray-400 text-sm mb-3">
                      As a ghoul, you automatically receive <strong>Potence 1 for free</strong>. This power is already assigned and doesn't count against any advancement limits. You have three innate vampire power trees (Celerity, Fortitude, and Potence) that you can advance during play using XP.
                    </p>
                    <div className="p-3 rounded-lg border-2 border-green-500 bg-green-500 bg-opacity-20">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-bold text-lg">Potence</h5>
                        <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm">✓</span>
                        </div>
                      </div>
                      <div className="p-2 rounded border border-green-400 bg-green-400 bg-opacity-10">
                        <div className="flex items-center mb-1">
                          <div className="w-4 h-4 rounded-full mr-2 bg-green-500" />
                          <span className="font-medium text-sm">Level 1 - FREE</span>
                        </div>
                        <div className="text-xs text-gray-300">Shatter</div>
                        <p className="text-xs text-green-300 mt-1 italic">Automatically granted - your free ghoul power</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Skip innate powers UI for ghouls—they get Potence 1 automatically */}
                {!(newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul') && (
                <div className={`${themeClasses.card} p-3`}>
                  <h4 className="font-bold mb-2">
                    Innate Powers ({newCharacter.faction === 'human' && newCharacter.subfaction === 'kinfolk' ? '1 dot' : 
                                   newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' ? '1 dot' :
                                   newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' ? '1 dot' :
                                   newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_fomori' ? '1 dot' :
                                   newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_gorgon' ? '1 dot' :
                                   newCharacter.faction === 'human' && newCharacter.subfaction === 'commoner' ? '1 dot' :
                                   newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' ? '1 dot' : '3 dots'} to assign)
                  </h4>
                  
                  {/* Shifter Flexible Power Selection */}
                  {newCharacter.faction === 'shifter' && newCharacter.innateTreeIds.length > 0 ? (
                    <div className="space-y-4">
                      {/* Power Level Distribution Display */}
                      <div className="bg-gray-700 rounded p-3">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Power Distribution:</span>
                          <span className="text-sm">
                            L1: {getPowerLevelDistribution(newCharacter.powers).level1}, 
                            L2: {getPowerLevelDistribution(newCharacter.powers).level2}, 
                            L3: {getPowerLevelDistribution(newCharacter.powers).level3}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400">
                          Level 3 ≤ Level 2 ≤ Level 1
                        </div>
                      </div>

                      {/* Available Powers by Tree */}
                      {newCharacter.innateTreeIds.map(treeId => {
                        const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                        if (!tree) return null;
                        
                        const currentLevels = newCharacter.powers[treeId] || {};
                        const totalDots = factionChangeCreationMode ? (newCharacter.creationDotsUsed || 0) : Object.values(newCharacter.powers).reduce(
                          (sum, treeLevels) => sum + Object.keys(treeLevels).length, 0
                        );
                        const maxDots = newCharacter.faction === 'human' && newCharacter.subfaction === 'kinfolk' ? 1 : 
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul' ? 0 : 3;
                        
                        return (
                          <div key={treeId} className="border border-gray-600 rounded p-3">
                            <h5 className="font-medium capitalize mb-2">{tree.tree_name}</h5>
                            
                            {/* Display all powers from all levels */}
                            <div className="space-y-3">
                              {[1, 2, 3].map(level => {
                                const hasLevel = currentLevels[level];
                                const powerText = level === 1 ? tree.level1_powers : 
                                                level === 2 ? tree.level2_powers : tree.level3_powers;
                                
                                // For faction changes, we need different constraint logic
                                let canAddByRatio = true;
                                if (factionChangeCreationMode && newCharacter.faction === 'shifter') {
                                  // During shifter faction changes, only check ratios for shifter trees
                                  // Get only shifter-specific powers for ratio checking
                                  const shifterTreeIds = newCharacter.innateTreeIds || [];
                                  const shifterPowers = {};
                                  shifterTreeIds.forEach(treeId => {
                                    if (newCharacter.powers[treeId]) {
                                      shifterPowers[treeId] = newCharacter.powers[treeId];
                                    }
                                  });
                                  canAddByRatio = canAddShifterPower(shifterPowers, level);
                                } else if (newCharacter.faction === 'shifter') {
                                  // Normal shifter character creation - apply full ratio constraints
                                  canAddByRatio = canAddShifterPower(newCharacter.powers, level);
                                }
                                const canAdd = !hasLevel && totalDots < maxDots && canAddByRatio;
                                
                                return (
                                  <div key={level} className={`p-2 rounded border ${
                                    hasLevel ? 'border-green-500 bg-green-500 bg-opacity-20' : 
                                    canAdd ? 'border-gray-500' : 'border-gray-700 opacity-50'
                                  }`}>
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-sm font-medium">Level {level}</span>
                                      <button
                                        onClick={() => {
                                          if (hasLevel) {
                                            // Remove power
                                            const newPowers = { ...newCharacter.powers };
                                            delete newPowers[treeId][level];
                                            if (Object.keys(newPowers[treeId]).length === 0) {
                                              delete newPowers[treeId];
                                            }
                                            const baseCharacterUpdate = { ...newCharacter, powers: newPowers };
                                            // Update creation dots counter for faction changes
                                            const updatedCharacter = factionChangeCreationMode ? {
                                              ...baseCharacterUpdate,
                                              creationDotsUsed: Math.max(0, (baseCharacterUpdate.creationDotsUsed || 0) - 1)
                                            } : baseCharacterUpdate;
                                            setNewCharacter(updatedCharacter);
                                          } else if (canAdd) {
                                            // Add power
                                            const baseCharacterUpdate = {
                                              ...newCharacter,
                                              powers: {
                                                ...newCharacter.powers,
                                                [treeId]: {
                                                  ...currentLevels,
                                                  [level]: true
                                                }
                                              }
                                            };
                                            // Update creation dots counter for faction changes
                                            const updatedCharacter = factionChangeCreationMode ? {
                                              ...baseCharacterUpdate,
                                              creationDotsUsed: (baseCharacterUpdate.creationDotsUsed || 0) + 1
                                            } : baseCharacterUpdate;
                                            setNewCharacter(updatedCharacter);
                                          }
                                        }}
                                        className={`px-3 py-1 rounded text-sm ${
                                          hasLevel
                                            ? 'bg-green-600 hover:bg-green-700 text-white'
                                            : canAdd
                                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                            : 'bg-gray-800 cursor-not-allowed text-gray-500'
                                        }`}
                                        disabled={!hasLevel && !canAdd}
                                      >
                                        {hasLevel ? 'Remove' : canAdd ? 'Add' : 'Blocked'}
                                      </button>
                                    </div>
                                    <div className="text-xs text-gray-300">
                                      {powerText || 'Powers vary by tree'}
                                    </div>
                                    {!canAdd && !hasLevel && !canAddByRatio && (
                                      <div className="text-xs text-yellow-400 mt-1">
                                        Would violate level ratio constraints
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Standard Power Selection for Non-Shifters */
                    newCharacter.innateTreeIds.length > 0 ? (
                      <div className="space-y-2">
                        {newCharacter.innateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          if (!tree) return null;
                          
                          const currentLevels = newCharacter.powers[treeId] || {};
                          const totalDots = factionChangeCreationMode ? (newCharacter.creationDotsUsed || 0) : Object.values(newCharacter.powers).reduce(
                            (sum, treeLevels) => sum + Object.keys(treeLevels).length, 0
                          );
                        const maxDots = newCharacter.faction === 'human' && newCharacter.subfaction === 'kinfolk' ? 1 : 
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_fomori' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_gorgon' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'commoner' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' ? 1 :
                                       newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul' ? 0 : 3;                          return (
                            <div key={treeId} className="border border-gray-600 rounded p-3">
                              <h5 className="font-medium capitalize mb-2">{tree.tree_name}</h5>
                              {[1, 2, 3].map(level => {
                                const hasLevel = currentLevels[level];
                                const canAdd = !hasLevel && totalDots < maxDots;
                                
                                const powerText = level === 1 ? tree.level1_powers : 
                                                level === 2 ? tree.level2_powers : tree.level3_powers;
                                
                                return (
                                  <div key={level} className="border border-gray-600 rounded p-2 mb-2">
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-sm font-medium">Level {level}</span>
                                      <button
                                        onClick={() => {
                                          if (hasLevel) {
                                            const newPowers = { ...newCharacter.powers };
                                            delete newPowers[treeId][level];
                                            if (Object.keys(newPowers[treeId]).length === 0) {
                                              delete newPowers[treeId];
                                            }
                                            const baseCharacterUpdate = { ...newCharacter, powers: newPowers };
                                            // Update creation dots counter for faction changes
                                            const updatedCharacter = factionChangeCreationMode ? {
                                              ...baseCharacterUpdate,
                                              creationDotsUsed: Math.max(0, (baseCharacterUpdate.creationDotsUsed || 0) - 1)
                                            } : baseCharacterUpdate;
                                            setNewCharacter(updatedCharacter);
                                          } else if (canAdd) {
                                            const baseCharacterUpdate = {
                                              ...newCharacter,
                                              powers: {
                                                ...newCharacter.powers,
                                                [treeId]: {
                                                  ...currentLevels,
                                                  [level]: true
                                                }
                                              }
                                            };
                                            // Update creation dots counter for faction changes
                                            const updatedCharacter = factionChangeCreationMode ? {
                                              ...baseCharacterUpdate,
                                              creationDotsUsed: (baseCharacterUpdate.creationDotsUsed || 0) + 1
                                            } : baseCharacterUpdate;
                                            setNewCharacter(updatedCharacter);
                                          }
                                        }}
                                        className={`px-3 py-1 rounded text-sm ${
                                          hasLevel
                                            ? 'bg-blue-600 hover:bg-blue-700'
                                            : canAdd
                                            ? 'bg-gray-700 hover:bg-gray-600'
                                            : 'bg-gray-800 cursor-not-allowed'
                                        }`}
                                        disabled={!hasLevel && !canAdd}
                                      >
                                        {hasLevel ? 'Remove' : 'Add'}
                                      </button>
                                    </div>
                                    <div className="text-xs text-gray-300">
                                      {powerText || 'Powers vary by tree'}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-400">No innate power trees available for this subfaction.</p>
                    )
                  )}
                  
                  <div className="mt-3 text-sm text-center">
                    Dots Used: {factionChangeCreationMode ? (newCharacter.creationDotsUsed || 0) : Object.values(newCharacter.powers).reduce(
                      (sum, treeLevels) => sum + Object.keys(treeLevels).length, 0
                    )} / {newCharacter.faction === 'human' && newCharacter.subfaction === 'kinfolk' ? 1 : 
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' ? 1 :
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' ? 1 :
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_fomori' ? 1 :
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_gorgon' ? 1 :
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'commoner' ? 1 :
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' ? 1 :
                        newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul' ? 0 : 3}
                  </div>
                </div>
                )}

                {/* Add Claimed Status Free Powers Section */}
                {newCharacter.claimedStatus === 'gorgon' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">🐍 Claimed Gorgon Free Power (Automatic)</h4>
                    <p className="text-gray-400 mb-3">
                      As a character claimed by Gorgon, you automatically receive the first dot of the Gorgon tree for free. 
                      This represents your initial connection to dream reality.
                    </p>
                    
                    <div className="p-3 rounded-lg border-2 border-purple-500 bg-purple-500 bg-opacity-20">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-bold text-lg">Gorgon Tree</h5>
                        <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm">✓</span>
                        </div>
                      </div>
                      
                      <div className="p-3 rounded border border-purple-400 bg-purple-400 bg-opacity-20">
                        <div className="flex items-center mb-2">
                          <div className="w-4 h-4 rounded-full mr-2 bg-purple-500" />
                          <span className="font-medium">Level 1 - FREE</span>
                        </div>
                        <div className="text-sm text-gray-300">
                          Hallucination
                        </div>
                        <p className="text-xs text-purple-300 mt-1 italic">
                          Automatically granted - your first manifestation of dream power
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-3 p-3 bg-purple-600 bg-opacity-20 rounded-lg border border-purple-500">
                      <p className="text-sm text-purple-300">
                        🎁 <strong>Free Power:</strong> This first dot is granted automatically and doesn't count against your creation dot limit. 
                        You can purchase additional levels of Gorgon powers during advancement.
                      </p>
                    </div>
                  </div>
                )}

                {/* Add Claimed Fomori Free Power Section */}
                {newCharacter.claimedStatus === 'fomori' && newCharacter.selectedFomoriTree && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">👹 Claimed Fomori Free Power (Automatic)</h4>
                    <p className="text-gray-400 mb-3">
                      As a character possessed by a {formatDisplayText(newCharacter.selectedFomoriTree)} Bane, you automatically receive the first dot 
                      of that manifestation tree for free. This represents your initial corruption by the Wyrm spirit.
                    </p>
                    
                    <div className="p-3 rounded-lg border-2 border-red-500 bg-red-500 bg-opacity-20">
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-bold text-lg capitalize">{formatDisplayText(newCharacter.selectedFomoriTree)} Tree</h5>
                        <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm">✓</span>
                        </div>
                      </div>
                      
                      <div className="p-3 rounded border border-red-400 bg-red-400 bg-opacity-20">
                        <div className="flex items-center mb-2">
                          <div className="w-4 h-4 rounded-full mr-2 bg-red-500" />
                          <span className="font-medium">Level 1 - FREE</span>
                        </div>
                        <div className="text-sm text-gray-300">
                          {(() => {
                            const tree = gameData.powerTrees.find(t => t.tree_id === newCharacter.selectedFomoriTree);
                            return tree?.level1_powers || 'Powers vary by tree';
                          })()}
                        </div>
                        <p className="text-xs text-red-300 mt-1 italic">
                          Automatically granted - your first manifestation of Bane corruption
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-3 p-3 bg-red-600 bg-opacity-20 rounded-lg border border-red-500">
                      <p className="text-sm text-red-300">
                        🎁 <strong>Free Power:</strong> This first dot is granted automatically and doesn't count against your creation dot limit. 
                        You can purchase additional levels of Bane powers during advancement.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );

        case 3: // Freebie Points / XP Summary
          // For humans, show freebie points interface
          if (newCharacter.faction === 'human') {
            const calculateFreebieSpent = () => {
              const isHuman = newCharacter.faction === 'human';
              let flatTotal = 0;
              let progressiveCount = 0;

              Object.entries(newCharacter.merits || {}).forEach(([meritId, qty]) => {
                const md = gameData.merits.find(m => m.merit_id === meritId);
                if (md?.special_notes?.includes('Does not increase cost of future merits')) {
                  flatTotal += 3; // Flat-cost merits always 3 XP (never free)
                } else if (md?.can_purchase_multiple === 'true') {
                  progressiveCount += qty;
                } else {
                  progressiveCount += 1;
                }
              });

              // Progressive merit total using closed-form sum
              // Human:     0 + 3 + 6 + ... + 3*(N-1) = 3 * N*(N-1)/2
              // Non-human: 3 + 6 + 9 + ... + 3*N     = 3 * N*(N+1)/2
              const N = Math.max(0, progressiveCount - (newCharacter.kinfolkGrantedAfterFreeMerit ? 1 : 0));
              const progressiveTotal = isHuman
                ? 3 * N * (N - 1) / 2
                : 3 * N * (N + 1) / 2;

              return flatTotal + progressiveTotal;
            };
            
            const freebieSpent = calculateFreebieSpent();
            const freebieRemaining = newCharacter.freebieXP - freebieSpent;
            
            return (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold mb-2">Character Creation</h3>

                {/* Merits */}
                <div className={`${themeClasses.card} p-3`}>
                  <h4 className="font-bold mb-2">Available Merits</h4>
                  {newCharacter.faction === 'human' && newCharacter.checkInCount === 0 && (
                    <div className="mb-2 p-3 bg-blue-600 bg-opacity-20 rounded-lg border border-blue-500">
                      <p className="text-blue-300 text-sm">
                        💡 <strong>Humans get one free merit during character creation.</strong> Select any merit below at no cost. You can change your selection by removing and selecting a different merit.
                      </p>
                    </div>
                  )}
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {getAvailableMerits(newCharacter).map(merit => {
                      const hasMerit = (newCharacter.merits || {})[merit.merit_id];
                      const isRequiredMerit = merit.merit_id === 'kinfolk' && newCharacter.subfaction === 'kinfolk';
                      const cost = calculateXPCost(newCharacter, 'merit', merit.merit_id);
                      const canAfford = freebieRemaining >= cost;
                      const prereq = getMeritPrereqStatus(newCharacter, merit.merit_id);

                      // For humans during character creation, handle free merit selection
                      const isHuman = newCharacter.faction === 'human';
                      const isCharacterCreation = (newCharacter.checkInCount || 0) === 0;
                      const meritKeys = Object.keys(newCharacter.merits || {});
                      // Only count merits that actually use the free slot (flat-cost merits like Kinfolk/Delirium don't use it)
                      const isFlatCostMerit = (mid) => {
                        const md = gameData.merits.find(m => m.merit_id === mid);
                        return md?.special_notes?.includes('Does not increase cost of future merits');
                      };
                      const hasAnyFreeMeritSelected = meritKeys.some(mid => !isFlatCostMerit(mid));

                      // During character creation for humans:
                      // - If no merits selected yet: don't show XP costs, all available
                      // - If one merit selected: grey out all others, allow switching
                      const showFreeMeritUI = isHuman && isCharacterCreation && !isFlatCostMerit(merit.merit_id);
                      const shouldGreyOut = showFreeMeritUI && hasAnyFreeMeritSelected && !hasMerit;
                      const isDisabledByFreeMerit = shouldGreyOut || !prereq.met;

                      return (
                        <div key={merit.merit_id} className={`p-3 rounded border ${
                          hasMerit
                            ? 'border-green-500 bg-green-500 bg-opacity-20'
                            : !prereq.met
                              ? 'border-gray-700 opacity-50'
                              : shouldGreyOut
                              ? 'border-gray-600 opacity-50'
                              : 'border-gray-600'
                        }`}>
                          <div className="flex justify-between items-start">
                            <div>
                              <h5 className="font-medium">
                                {merit.merit_name}
                                {merit.can_purchase_multiple === 'true' && hasMerit && (
                                  <span className="ml-2 text-sm text-blue-400">(Currently: {hasMerit})</span>
                                )}
                              </h5>
                              <p className="text-xs text-gray-400 mt-1">{merit.description}</p>
                              {merit.special_notes && (
                                <p className="text-xs text-yellow-400 mt-1">{merit.special_notes}</p>
                              )}
                              {!prereq.met && prereq.label && (
                                <p className="text-xs text-red-400 mt-1">⛔ {prereq.label}</p>
                              )}
                            </div>
                            <div className="text-right ml-4">
                              {/* For humans during character creation, don't show XP cost since first merit is free */}
                              {!showFreeMeritUI && (
                                <div className="text-sm font-medium">
                                  {cost === 0 ? 'FREE' : `${cost} XP`}
                                </div>
                              )}
                              <div className="flex gap-1 mt-2">
                                {merit.can_purchase_multiple === 'true' ? (
                                  <>
                                    <button
                                      onClick={() => {
                                        if ((canAfford || showFreeMeritUI) && !isDisabledByFreeMerit) {
                                          setNewCharacter({
                                            ...newCharacter,
                                            merits: {
                                              ...(newCharacter.merits || {}),
                                              [merit.merit_id]: ((newCharacter.merits || {})[merit.merit_id] || 0) + 1
                                            }
                                          });
                                        }
                                      }}
                                      className={`px-2 py-1 rounded text-sm ${
                                        (canAfford || showFreeMeritUI) && !isDisabledByFreeMerit
                                          ? 'bg-blue-600 hover:bg-blue-700'
                                          : 'bg-gray-700 cursor-not-allowed'
                                      }`}
                                      disabled={!(canAfford || showFreeMeritUI) || isDisabledByFreeMerit}
                                    >
                                      +
                                    </button>
                                    {hasMerit && (
                                      <button
                                        onClick={() => {
                                          const newMerits = { ...newCharacter.merits };
                                          if (newMerits[merit.merit_id] > 1) {
                                            newMerits[merit.merit_id] -= 1;
                                          } else {
                                            delete newMerits[merit.merit_id];
                                          }
                                          setNewCharacter({ ...newCharacter, merits: newMerits });
                                        }}
                                        className="px-2 py-1 rounded text-sm bg-red-600 hover:bg-red-700"
                                      >
                                        -
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <button
                                    onClick={() => {
                                      if (hasMerit) {
                                        const newMerits = { ...newCharacter.merits };
                                        delete newMerits[merit.merit_id];
                                        const extraFields = merit.merit_id === 'kinfolk' ? { kinfolkTribe: null } : {};
                                        setNewCharacter({ ...newCharacter, merits: newMerits, ...extraFields });
                                      } else if ((canAfford || showFreeMeritUI) && !isDisabledByFreeMerit) {
                                        setNewCharacter({
                                          ...newCharacter,
                                          merits: {
                                            ...newCharacter.merits,
                                            [merit.merit_id]: true
                                          }
                                        });
                                      }
                                    }}
                                    className={`px-3 py-1 rounded text-sm ${
                                      hasMerit
                                        ? 'bg-red-600 hover:bg-red-700'
                                        : (canAfford || showFreeMeritUI) && !isDisabledByFreeMerit
                                        ? 'bg-blue-600 hover:bg-blue-700'
                                        : 'bg-gray-700 cursor-not-allowed'
                                    }`}
                                    disabled={isRequiredMerit || (!hasMerit && (!(canAfford || showFreeMeritUI) || isDisabledByFreeMerit))}
                                  >
                                    {isRequiredMerit ? 'Required' : hasMerit ? 'Remove' : 'Add'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Kinfolk merit tribe selection */}
                {newCharacter.merits?.kinfolk && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-1">Kinfolk Tribe</h4>
                    <p className="text-gray-400 text-sm mb-3">Select the shifter tribe your character is related to. New characters with this merit begin play with Shifter Lore and their tribe's lore at no cost.</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {gameData.subfactions
                        .filter(tribe => tribe.faction_id === 'shifter' && (tribe.type === 'tribe' || tribe.type === 'fera') && tribe.subfaction_id !== 'black_spiral_dancer' && tribe.subfaction_id !== 'fallen_fera')
                        .map(tribe => {
                          const isSelected = newCharacter.kinfolkTribe === tribe.subfaction_id;
                          return (
                            <button
                              key={tribe.subfaction_id}
                              onClick={() => setNewCharacter({
                                ...newCharacter,
                                kinfolkTribe: isSelected ? null : tribe.subfaction_id
                              })}
                              className={`p-2 rounded border text-sm text-left transition-all ${
                                isSelected
                                  ? 'border-green-500 bg-green-500 bg-opacity-20 text-green-300'
                                  : 'border-gray-600 hover:border-gray-400 text-gray-300'
                              }`}
                            >
                              {tribe.subfaction_name}
                              {isSelected && <span className="ml-1 text-green-400">✓</span>}
                            </button>
                          );
                        })}
                    </div>
                    {!newCharacter.kinfolkTribe && (
                      <p className="text-yellow-400 text-xs mt-2">Select a tribe to receive your free lores at character creation.</p>
                    )}
                  </div>
                )}
              </div>
            );
          } else {
            // For non-human factions, show completion message
            return (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold mb-2">Character Complete</h3>
                
                <div className={`${themeClasses.card} p-5 text-center`}>
                  <div className="mb-5">
                    <h4 className="text-2xl font-bold text-green-400 mb-2">
                      {factionChangeCreationMode ? '🔄 Faction Transformation Ready!' : '🎉 Character Creation Complete!'}
                    </h4>
                    <p className="text-lg text-gray-300">Your character has been successfully created with all starting abilities.</p>
                  </div>
                  
                  {/* Only show XP info for new character creation, not faction changes */}
                  {!factionChangeCreationMode && (
                    <>
                      <div className={`${themeClasses.card} p-3 bg-blue-500 bg-opacity-20 border border-blue-400`}>
                        <h5 className="text-xl font-bold text-blue-300 mb-2">Starting Experience Points</h5>
                        <div className="text-center">
                          <span className="text-3xl font-bold text-blue-400">27 XP</span>
                          <p className="text-blue-200 mt-2">
                            Your new character starts with 27 free experience points that can be spent in the Character Manager after creation.
                          </p>
                        </div>
                      </div>
                      
                      <div className="mt-5 text-gray-400">
                        <p className="mb-2">Use your starting XP to:</p>
                        <ul className="text-left max-w-md mx-auto space-y-1">
                          <li>• Increase skills beyond starting levels</li>
                          <li>• Purchase additional power dots</li>
                          <li>• Buy merits and advantages</li>
                          <li>• Enhance your character's capabilities</li>
                        </ul>
                      </div>
                      
                      <div className="mt-5 p-3 bg-yellow-600 bg-opacity-20 rounded-lg border border-yellow-500">
                        <p className="text-yellow-300 text-sm">
                          💡 <strong>Tip:</strong> You can access the Character Manager after creating your character to spend your 27 starting XP and continue developing your character.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          }

        case 4: // Review & Confirm
          return (
            <div className="space-y-6">
              <h3 className="text-2xl font-bold mb-2">Review Character</h3>
              
              {/* Editable Character Information */}
              <div className={`${themeClasses.card} p-3`}>
                <h4 className="font-bold mb-2">Character Information</h4>
                <div className="grid md:grid-cols-2 gap-2">
                  <div>
                    <label className={themeClasses.label}>Character Name</label>
                    <input
                      type="text"
                      value={newCharacter.name || ''}
                      onChange={(e) => setNewCharacter(prev => ({ ...prev, name: e.target.value }))}
                      className={themeClasses.input}
                      placeholder="Enter character name..."
                    />
                  </div>
                  <div>
                    <label className={themeClasses.label}>Player Name</label>
                    <input
                      type="text"
                      value={newCharacter.player || ''}
                      onChange={(e) => setNewCharacter(prev => ({ ...prev, player: e.target.value }))}
                      className={themeClasses.input}
                      placeholder="Enter player name..."
                    />
                  </div>
                </div>
                {(!newCharacter.name || !newCharacter.player) && (
                  <div className="mt-3 p-3 bg-yellow-600 bg-opacity-20 rounded-lg">
                    <div className="text-yellow-300 text-sm">
                      💡 <strong>Important:</strong> {!newCharacter.name && 'Character name'}{!newCharacter.name && !newCharacter.player && ' and '}{!newCharacter.player && 'Player name'} {(!newCharacter.name || !newCharacter.player) ? 'should be filled in before creating the character' : ''}.
                    </div>
                  </div>
                )}
              </div>
              
              <div className="grid md:grid-cols-2 gap-5">
                {/* Basic Info Summary */}
                <div className={`${themeClasses.card} p-3`}>
                  <h4 className="font-bold mb-2">Character Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Name:</span>
                      <span>{newCharacter.name || 'Unnamed'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Player:</span>
                      <span>{newCharacter.player || 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Faction:</span>
                      <span className="capitalize">{isAnanasi2026(newCharacter) ? 'Ananasi [Shifter]' : isBastet2026(newCharacter) ? 'Bastet [Shifter]' : isGrondr2026(newCharacter) ? 'Grondr [Shifter]' : isGurahl2026(newCharacter) ? 'Gurahl [Shifter]' : isRatkin2026(newCharacter) ? 'Ratkin [Shifter]' : isCorax2026(newCharacter) ? 'Corax [Shifter]' : isFallenFera2026(newCharacter) ? 'Fallen Fera [Shifter]' : formatDisplayText(newCharacter.faction)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Subfaction:</span>
                      <span className="capitalize">{formatDisplayText(newCharacter.subfaction)}</span>
                    </div>
                    {newCharacter.faction === 'shifter' && newCharacter.rank && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Rank:</span>
                        <span className="capitalize">{newCharacter.rank}</span>
                      </div>
                    )}
                    {newCharacter.faction === 'vampire' && newCharacter.generation && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Generation:</span>
                        <span>{newCharacter.generation}</span>
                      </div>
                    )}
                    {newCharacter.faction === 'wraith' && newCharacter.legion && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Legion:</span>
                        <span className="capitalize">{formatDisplayText(newCharacter.legion)}</span>
                      </div>
                    )}
                    {newCharacter.faction === 'wraith' && newCharacter.guild && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Guild:</span>
                        <span className="capitalize">{formatDisplayText(newCharacter.guild)}</span>
                      </div>
                    )}
                    {newCharacter.claimedStatus && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Claimed Status:</span>
                        <span className="capitalize">{newCharacter.claimedStatus}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Claimed Status Summary */}
                {newCharacter.claimedStatus && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Claimed Status</h4>
                    <div className="text-sm">
                      <div className="flex justify-between mb-2">
                        <span className="capitalize">Claimed by {newCharacter.claimedStatus}</span>
                        <span className={newCharacter.claimedStatus === 'gorgon' ? 'text-purple-400' : 'text-red-400'}>✓</span>
                      </div>
                      {newCharacter.claimedStatus === 'fomori' && newCharacter.selectedFomoriTree && (
                        <div className="text-xs text-gray-400">
                          <strong>Bane Manifestation:</strong> {gameData.powerTrees.find(t => t.tree_id === newCharacter.selectedFomoriTree)?.tree_name}
                        </div>
                      )}
                      {newCharacter.claimedStatus === 'gorgon' && (
                        <div className="text-xs text-gray-400">
                          <strong>Additional Powers:</strong> Gorgon tree + Frail fundamental power
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Stats */}
                <div className={`${themeClasses.card} p-3`}>
                  <h4 className="font-bold mb-2">Statistics</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Health:</span>
                      <span>{newCharacter.stats.health}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Willpower:</span>
                      <span>{newCharacter.stats.willpower}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">{newCharacter.stats.energyType}:</span>
                      <span>{newCharacter.stats.energy}</span>
                    </div>
                    {!isAnanasi2026(newCharacter) && <div className="flex justify-between">
                      <span className="text-gray-400">{newCharacter.stats.virtueType}:</span>
                      <span>{newCharacter.stats.virtue}</span>
                    </div>}
                  </div>
                </div>

                {/* Skills */}
                <div className={`${themeClasses.card} p-3`}>
                  <h4 className="font-bold mb-2">Skills</h4>
                  {Object.entries(newCharacter.skills).length > 0 ? (
                    <div className="space-y-1 text-sm">
                      {Object.entries(newCharacter.skills).map(([skillId, level]) => {
                        const skill = gameData.skills?.find(s => s && s.skill_id === skillId);
                        return (
                          <div key={skillId} className="flex justify-between">
                            <span className="capitalize">{skill?.skill_name || skillId}:</span>
                            <span>{level}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-sm">No skills assigned</p>
                  )}
                </div>

                {/* Powers */}
                <div className={`${themeClasses.card} p-3`}>
                  <h4 className="font-bold mb-2">Powers</h4>
                  {Object.entries(newCharacter.powers).length > 0 ? (
                    <div className="space-y-2 text-sm">
                      {Object.entries(newCharacter.powers).map(([treeId, levels]) => {
                        const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                        return (
                          <div key={treeId}>
                            <span className="capitalize font-medium">{tree?.tree_name || treeId}:</span>
                            <span className="ml-2">Levels {Object.keys(levels).join(', ')}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-sm">No powers assigned</p>
                  )}
                </div>

                {/* Innate Trees */}
                {(newCharacter.innateTreeIds || []).length > 0 && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Innate Power Trees</h4>
                    <div className="space-y-1 text-sm">
                      {(newCharacter.innateTreeIds || []).map(treeId => {
                        const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                        return (
                          <div key={treeId} className="flex justify-between">
                            <span className="capitalize">{tree?.tree_name || treeId}</span>
                            <span className="text-green-400">✓</span>
                          </div>
                        );
                      })}
                    </div>
                    {newCharacter.faction === 'wraith' && (
                      <p className="text-xs text-blue-400 mt-2">Custom selected for Wraith</p>
                    )}
                    {newCharacter.faction === 'vampire' && newCharacter.subfaction === 'caitiff' && (
                      <p className="text-xs text-red-400 mt-2">Custom selected for Caitiff</p>
                    )}
                    {newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' && (
                      <p className="text-xs text-purple-400 mt-2">Custom selected for Sorcerer</p>
                    )}
                  </div>
                )}


                {/* Shadow Archetype for Wraiths */}
                {newCharacter.faction === 'wraith' && newCharacter.shadowArchetype && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Shadow Archetype</h4>
                    <div className="text-sm">
                      <div className="flex justify-between mb-2">
                        <span className="capitalize">{gameData.shadowArchetypes.find(a => a.archetype_id === newCharacter.shadowArchetype)?.archetype_name || newCharacter.shadowArchetype}</span>
                        <span className="text-red-400">✓</span>
                      </div>
                      <div className="text-xs text-gray-400 mb-2">
                        <strong>Selected Thorn:</strong> {newCharacter.selectedThorn || 'None'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Passions for Wraiths */}
                {newCharacter.faction === 'wraith' && newCharacter.selectedPassions && newCharacter.selectedPassions.length > 0 && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Passions</h4>
                    <div className="text-sm">
                      {newCharacter.selectedPassions.map((passionId, index) => {
                        const passion = gameData.passions.find(p => p.passion_id === passionId);
                        return passion ? (
                          <div key={passionId} className="flex justify-between mb-1">
                            <span className="capitalize">{passion.passion_name}</span>
                            <span className="text-purple-400">✓</span>
                          </div>
                        ) : null;
                      })}
                      <div className="text-xs text-gray-400 mt-2">
                        <strong>Selected:</strong> {newCharacter.selectedPassions.length}/2 passions
                      </div>
                    </div>
                  </div>
                )}

                {/* Fellowship for Sorcerers */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Fellowship</h4>
                    {newCharacter.fellowship ? (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span className="capitalize">{gameData.powerTrees.find(t => t.tree_id === newCharacter.fellowship)?.tree_name || newCharacter.fellowship}</span>
                          <span className="text-blue-400">✓</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No Fellowship (Independent)</p>
                    )}
                  </div>
                )}

                {/* Faithful Bounty Tree */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Divine Bounty</h4>
                    {newCharacter.innateTreeIds.length > 0 ? (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span className="capitalize">{gameData.powerTrees.find(t => t.tree_id === newCharacter.innateTreeIds[0])?.tree_name || newCharacter.innateTreeIds[0]}</span>
                          <span className="text-yellow-400">✓</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-1">Your only power tree - divine covenant restriction</p>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No Bounty Selected</p>
                    )}
                  </div>
                )}

                {/* Drone Tree */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Weaver Tree</h4>
                    {newCharacter.innateTreeIds.length > 0 ? (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span className="capitalize">{gameData.powerTrees.find(t => t.tree_id === newCharacter.innateTreeIds[0])?.tree_name || newCharacter.innateTreeIds[0]}</span>
                          <span className="text-cyan-400">✓</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-1">Your only power tree - Pattern Web binding restriction</p>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No Tree Selected</p>
                    )}
                  </div>
                )}

                {/* Fomori Tree */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_fomori' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Bane Tree</h4>
                    {newCharacter.innateTreeIds.length > 0 ? (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span className="capitalize">{gameData.powerTrees.find(t => t.tree_id === newCharacter.innateTreeIds[0])?.tree_name || newCharacter.innateTreeIds[0]}</span>
                          <span className="text-red-400">✓</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-1">Your only power tree - Bane possession restriction</p>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No Tree Selected</p>
                    )}
                  </div>
                )}

                {/* Gorgon Tree */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_gorgon' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Gorgon Tree</h4>
                    {newCharacter.innateTreeIds.length > 0 ? (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span className="capitalize">{gameData.powerTrees.find(t => t.tree_id === newCharacter.innateTreeIds[0])?.tree_name || newCharacter.innateTreeIds[0]}</span>
                          <span className="text-purple-400">✓</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-1">Your only power tree - Dream reality restriction</p>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No Tree Selected</p>
                    )}
                  </div>
                )}

                {/* Commoner Talent Tree */}
                {newCharacter.faction === 'human' && newCharacter.subfaction === 'commoner' && (
                  <div className={`${themeClasses.card} p-3`}>
                    <h4 className="font-bold mb-2">Talent Tree</h4>
                    {newCharacter.innateTreeIds.length > 0 ? (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span className="capitalize">{gameData.powerTrees.find(t => t.tree_id === newCharacter.innateTreeIds[0])?.tree_name || newCharacter.innateTreeIds[0]}</span>
                          <span className="text-green-400">✓</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-1">Your innate talent - can learn other talents during advancement</p>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No Talent Selected</p>
                    )}
                  </div>
                )}

                {/* Free Lore Preview - Only show for new character creation */}
                {!factionChangeCreationMode && (() => {
                  // Calculate what free lore will be assigned
                  const previewCharacter = assignFreeLore(newCharacter);
                  const freeLores = previewCharacter.lores || [];
                  
                  return freeLores.length > 0 && (
                    <div className={`${themeClasses.card} p-3 md:col-span-2`}>
                      <h4 className="font-bold mb-2">🎁 Free Lore (Automatic)</h4>
                      <p className="text-gray-400 text-sm mb-3">
                        Based on your faction and subfaction choices, you'll automatically receive these lore pieces at character creation:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {freeLores.map((loreEntry, index) => {
                          const lore = gameData.lores.find(l => l.lore_id === loreEntry.lore_id);
                          return (
                            <span key={`${loreEntry.lore_id}-${index}`} className="px-3 py-1 bg-green-600 rounded text-sm">
                              {lore?.lore_name || loreEntry.lore_id}
                            </span>
                          );
                        })}
                      </div>
                      <div className="mt-2 p-2 bg-green-600 bg-opacity-20 rounded-lg border border-green-500">
                        <p className="text-xs text-green-300">
                          💡 <strong>Character Knowledge:</strong> These represent the basic knowledge your character would 
                          naturally have about their own supernatural nature and community. No XP cost required!
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {/* Merits */}
                {Object.entries(newCharacter.merits).length > 0 && (
                  <div className={`${themeClasses.card} p-3 md:col-span-2`}>
                    <h4 className="font-bold mb-2">Merits</h4>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(newCharacter.merits).map(([meritId, value]) => {
                        const merit = gameData.merits.find(m => m.merit_id === meritId);
                        const isStackable = merit?.can_purchase_multiple === 'true';
                        const displayText = isStackable && value > 1 ? `${merit?.merit_name || meritId} (x${value})` : (merit?.merit_name || meritId);
                        return (
                          <span key={meritId} className="px-3 py-1 bg-blue-600 rounded text-sm">
                            {displayText}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-center">
                <button
                  onClick={async () => {
                    let finalCharacter = {
                      ...newCharacter,
                      id: factionChangeCreationMode && originalCharacterForFactionChange ? 
                          originalCharacterForFactionChange.id : 
                          Date.now() + Math.random(),
                      created: factionChangeCreationMode && originalCharacterForFactionChange ? 
                               originalCharacterForFactionChange.created : 
                               new Date().toISOString(),
                      lastModified: new Date().toISOString()
                    };
                    delete finalCharacter.kinfolkGrantedDuringCreation;
                    delete finalCharacter.kinfolkGrantedAfterFreeMerit;
                    delete finalCharacter.boneGnawerFundamentalGranted;
                    delete finalCharacter.ananasiPreviousPatron;
                    delete finalCharacter.selectedChangingBreed;
                    if (!factionChangeCreationMode && isAnanasi2026(finalCharacter)) {
                      finalCharacter.ananasiStartingRankPending = true;
                    }
                    if (!factionChangeCreationMode && isBastet2026(finalCharacter)) {
                      finalCharacter.bastetStartingRankPending = true;
                    }
                    if (!factionChangeCreationMode && isGrondr2026(finalCharacter)) {
                      finalCharacter.grondrStartingRankPending = true;
                    }
                    if (!factionChangeCreationMode && finalCharacter.faction === 'shifter' && GAROU_TRIBES.has(finalCharacter.subfaction)) {
                      finalCharacter.garouStartingRankPending = true;
                    }
                    if (!factionChangeCreationMode && finalCharacter.merits?.kinfolk) {
                      finalCharacter.advancementHistory = [
                        ...(finalCharacter.advancementHistory || []),
                        { type: 'merit', itemId: 'kinfolk', cost: 0, kinfolkPurchase: true, checkIn: 0, timestamp: finalCharacter.lastModified }
                      ];
                    }
                    
                    // Handle energy preservation for faction changes
                    if (factionChangeCreationMode && newCharacter.preservedEnergy !== undefined) {
                      const newMaxEnergy = finalCharacter.stats.maxEnergy;
                      finalCharacter = {
                        ...finalCharacter,
                        stats: {
                          ...finalCharacter.stats,
                          energy: Math.min(newCharacter.preservedEnergy, newMaxEnergy)
                        }
                      };
                    }
                    
                    // Handle Specter creation — max Angst and strip wizard-only flag
                    if (finalCharacter.specter) {
                      finalCharacter = {
                        ...finalCharacter,
                        stats: { ...finalCharacter.stats, virtue: 10 },
                        specter: undefined
                      };
                    } else {
                      const { specter: _specter, ...withoutSpecter } = finalCharacter;
                      finalCharacter = withoutSpecter;
                    }

                    // Handle fundamental powers for claimed status
                    if (finalCharacter.claimedStatus === 'gorgon') {
                      const currentFundamentals = finalCharacter.fundamentalPowers || [];
                      const hasFrail = currentFundamentals.some(power => power.toLowerCase().includes('frail'));
                      const hasSenseSpirit = currentFundamentals.some(power => power.toLowerCase().includes('sense spirit'));
                      const newFundamentals = [...currentFundamentals];
                      
                      if (!hasFrail) {
                        newFundamentals.push('Frail');
                      }
                      if (!hasSenseSpirit) {
                        newFundamentals.push('Sense Spirit');
                      }
                      
                      finalCharacter = {
                        ...finalCharacter,
                        fundamentalPowers: newFundamentals
                      };
                      
                      // Add free first dot of Gorgon tree
                      const currentPowers = finalCharacter.powers || {};
                      if (!currentPowers.gorgon || !currentPowers.gorgon[1]) {
                        finalCharacter = {
                          ...finalCharacter,
                          powers: {
                            ...currentPowers,
                            gorgon: {
                              ...(currentPowers.gorgon || {}),
                              1: true
                            }
                          }
                        };
                      }
                    }
                    
                    // Handle fundamental Permatainted status for claimed characters
                    const shouldBePermatainted = finalCharacter.subfaction === 'claimed_drone' || 
                                                finalCharacter.subfaction === 'claimed_gorgon' ||
                                                finalCharacter.subfaction === 'claimed_fomori' ||
                                                finalCharacter.claimedStatus === 'gorgon' || 
                                                finalCharacter.claimedStatus === 'fomori';
                    
                    if (shouldBePermatainted) {
                      const isAlreadyPermatainted = finalCharacter.selfNerfs?.some(nerf => 
                        nerf.name === 'Permatainted'
                      );
                      
                      if (!isAlreadyPermatainted) {
                        let permataintedSource = '';
                        let permataintedDescription = '';
                        
                        if (finalCharacter.subfaction === 'claimed_drone') {
                          permataintedSource = 'drone_status';
                          permataintedDescription = 'Character is fundamentally Permatainted due to their Drone status and connection to the Weaver.';
                        } else if (finalCharacter.subfaction === 'claimed_gorgon' || finalCharacter.claimedStatus === 'gorgon') {
                          permataintedSource = 'gorgon_status';
                          permataintedDescription = 'Character is fundamentally Permatainted due to their Gorgon claimed status.';
                        } else if (finalCharacter.subfaction === 'claimed_fomori' || finalCharacter.claimedStatus === 'fomori') {
                          permataintedSource = 'fomori_status';
                          permataintedDescription = 'Character is fundamentally Permatainted due to their Fomori claimed status and Wyrm corruption.';
                        }
                        
                        const permataintedFlaw = {
                          id: Date.now(),
                          name: 'Permatainted',
                          description: permataintedDescription,
                          type: 'flaw',
                          category: 'Permatainted (Fundamental)',
                          source: permataintedSource
                        };
                        
                        finalCharacter = {
                          ...finalCharacter,
                          selfNerfs: [...(finalCharacter.selfNerfs || []), permataintedFlaw]
                        };
                      }
                    }
                    
                    // Handle Natus flaw requirement at character creation
                    if (finalCharacter.faction === 'shifter' && ['natus', 'bastet_natus'].includes(finalCharacter.breed) && !factionChangeCreationMode) {
                      const hasNatusFlaw = finalCharacter.selfNerfs?.some(nerf => nerf.source === 'natus') || false;
                      if (!hasNatusFlaw) {
                        alert('Natus characters must have a mandatory flaw at character creation. Please select a flaw from the Mandatory Flaw Selection section before completing character creation.');
                        return;
                      }
                    }
                    
                    // Handle Claimed Fomori free power
                    if (finalCharacter.claimedStatus === 'fomori' && finalCharacter.selectedFomoriTree) {
                      const currentPowers = finalCharacter.powers || {};
                      const treeId = finalCharacter.selectedFomoriTree;
                      if (!currentPowers[treeId] || !currentPowers[treeId][1]) {
                        finalCharacter = {
                          ...finalCharacter,
                          powers: {
                            ...currentPowers,
                            [treeId]: {
                              ...(currentPowers[treeId] || {}),
                              1: true
                            }
                          }
                        };
                      }
                    }
                    
                    // Assign free lore for new character creation (not faction changes)
                    if (!factionChangeCreationMode) {
                      finalCharacter = assignFreeLore(finalCharacter);
                    }
                    delete finalCharacter.bastetSenateLore;
                    
                    // Handle faction change completion - adjust remaining free powers BEFORE saving
                    if (factionChangeCreationMode) {
                      const dotsUsedInCreation = finalCharacter.creationDotsUsed || 0;
                      finalCharacter = {
                        ...finalCharacter,
                        tempFactionChangePowers: Math.max(0, (finalCharacter.tempFactionChangePowers || 0) - dotsUsedInCreation)
                      };
                      
                      // Update the existing character instead of creating a new one
                      // Use cloud update function which handles state management
                      try {
                        await cloudUpdateCharacter(currentCharacterIndex, finalCharacter);
                        console.log('Faction change successfully saved to cloud:', finalCharacter.name);
                      } catch (error) {
                        console.warn('Failed to save faction change to cloud:', error);
                        // Fallback to direct state update if cloud fails
                        const newCharacters = [...characters];
                        newCharacters[currentCharacterIndex] = finalCharacter;
                        setCharacters(newCharacters);
                      }
                    } else {
                      // Normal character creation - use cloud create function
                      try {
                        // Clean the character data before sending to ensure it's properly serializable
                        const cleanCharacter = {
                          ...finalCharacter,
                          // Ensure all arrays are properly initialized
                          selfNerfs: (finalCharacter.selfNerfs || []).map(nerf => ({
                            id: Number(nerf.id),
                            name: String(nerf.name || ''),
                            type: String(nerf.type || ''),
                            category: String(nerf.category || ''),
                            description: String(nerf.description || ''),
                            source: String(nerf.source || '')
                          })),
                          // Ensure other arrays are clean
                          lores: finalCharacter.lores || [],
                          advancementHistory: finalCharacter.advancementHistory || [],
                          xpHistory: finalCharacter.xpHistory || [],
                          fundamentalPowers: finalCharacter.fundamentalPowers || [],
                          selectedPassions: finalCharacter.selectedPassions || [],
                          innateTreeIds: finalCharacter.innateTreeIds || [],
                          claimedInnateTreeIds: finalCharacter.claimedInnateTreeIds || [],
                          thornOptions: finalCharacter.thornOptions || [],
                          teachingsReceived: finalCharacter.teachingsReceived || [],
                          teachingsGiven: finalCharacter.teachingsGiven || [],
                          sharedWith: finalCharacter.sharedWith || [],
                          factionChanges: finalCharacter.factionChanges || [],
                          validationErrors: finalCharacter.validationErrors || [],
                          buildPlans: finalCharacter.buildPlans || []
                        };
                        
                        console.log('🚀 Character creation data being sent:', {
                          name: cleanCharacter.name,
                          faction: cleanCharacter.faction,
                          subfaction: cleanCharacter.subfaction,
                          breed: cleanCharacter.breed,
                          hasStats: !!cleanCharacter.stats,
                          hasSelfNerfs: cleanCharacter.selfNerfs.length > 0,
                          selfNerfsCount: cleanCharacter.selfNerfs.length,
                          selfNerfsData: cleanCharacter.selfNerfs,
                          serializable: JSON.stringify(cleanCharacter).length > 0
                        });
                        
                        await cloudCreateCharacter(cleanCharacter);
                        console.log('Character successfully saved to cloud:', cleanCharacter.name);
                      } catch (error) {
                        console.error('Failed to save character to cloud:', error);
                        console.error('Error details:', error.response?.data || error.message);
                        // Show specific error message to user
                        alert(`Failed to save character: ${error.response?.data?.message || error.message || 'Unknown error'}. Character will be saved locally instead.`);
                        // Fallback to direct state update if cloud fails
                        setCharacters(prev => [...prev, finalCharacter]);
                      }
                    }
                    
                    if (factionChangeCreationMode) {
                      setFactionChangeCreationMode(false);
                      setOriginalCharacterForFactionChange(null);
                      setCurrentMode('character');
                      // Stay on the same character index since we updated existing character
                      
                      // Show success message for faction change
                      const successMessage = `✅ FACTION TRANSFORMATION COMPLETE!

${finalCharacter.name} has been successfully transformed into ${formatDisplayText(finalCharacter.faction)}!

What's Next:
• Review your new faction abilities and fundamental powers
• Check your updated energy and stats
• Your transformation has been recorded in character history
• Update your character's story and background

Your character is ready to play!`;
                      
                      alert(successMessage);
                    } else {
                      // Normal character creation
                      setCurrentMode('menu');
                    }
                    
                    setNewCharacter(null);
                    setCreationStep(0);
                    scrollToTop();
                  }}
                  className={`${themeClasses.button} px-8 py-3 text-lg`}
                  disabled={!newCharacter.name}
                >
                  {factionChangeCreationMode ? 'Complete Transformation' : 'Create Character'}
                </button>
              </div>
            </div>
          );

        default:
          return null;
      }
    };

    return (
      <div className={`min-h-screen ${themeClasses.base}`}>
        <div className="w-full max-w-6xl mx-auto px-2 py-4 sm:px-4 sm:py-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 space-y-3 sm:space-y-0">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold">
              {factionChangeCreationMode ? '🔄 Faction Transformation Setup' : 'Character Creation'}
            </h2>
            <button
              onClick={() => {
                if (factionChangeCreationMode) {
                  // Return to character view for faction changes
                  setFactionChangeCreationMode(false);
                  setOriginalCharacterForFactionChange(null);
                  setCurrentMode('character');
                } else {
                  // Normal creation cancellation
                  setCurrentMode('menu');
                }
                setNewCharacter(null);
                setCreationStep(0);
              }}
              className={themeClasses.danger}
            >
              <X className="w-4 h-4 mr-2 inline" />
              Cancel
            </button>
          </div>

          {/* Faction Change Notice */}
          {factionChangeCreationMode && (
            <div className="mb-6 p-4 bg-purple-600 bg-opacity-20 rounded-lg border border-purple-500">
              <h3 className="text-lg font-bold text-purple-300 mb-2">🔄 Supernatural Transformation in Progress</h3>
              <div className="text-sm text-gray-300">
                <p className="mb-2">
                  <strong>{originalCharacterForFactionChange?.name || newCharacter?.name}</strong> is undergoing transformation from{' '}
                  <span className="text-orange-400">{formatDisplayText(originalCharacterForFactionChange?.originalFaction || 'Unknown')}</span> to{' '}
                  <span className="text-purple-400">{formatDisplayText(newCharacter?.faction || 'Unknown')}</span>
                </p>
                <ul className="space-y-1 text-xs">
                  <li>• Your character's name, player, and XP are preserved</li>
                  <li>• You need to select new clan/tribe/court and supernatural abilities</li>
                  <li>• Current energy amount will be preserved (up to new faction maximum)</li>
                  <li>• Original faction info will be recorded in character history</li>
                </ul>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex justify-between mb-2">
              {['Basic Info', 'Subfaction', 'Skills & Powers', 'Freebie Points', 'Review'].map((step, index) => (
                <div
                  key={index}
                  className={`text-sm ${
                    index <= creationStep ? 'text-blue-400' : 'text-gray-500'
                  }`}
                >
                  {index === 1 && newCharacter.faction === 'shifter' && !factionChangeCreationMode && !newCharacter.selectedChangingBreed ? 'Changing Breed' : step}
                </div>
              ))}
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${((creationStep + 1) / 5) * 100}%` }}
              />
            </div>
          </div>

          {/* Content */}
          <div className={`${themeClasses.card} p-5`}>
            {renderCreationStep()}
          </div>

          {/* Navigation */}
          <div className="flex justify-between mt-5">
            <button
              onClick={() => {
                if (creationStep === 1 && newCharacter.faction === 'shifter' && !factionChangeCreationMode && newCharacter.selectedChangingBreed) {
                  setNewCharacter({ ...newCharacter, selectedChangingBreed: '' });
                } else if (creationStep === 0) {
                  // Go back to main menu from first page
                  setCurrentMode('menu');
                  setNewCharacter(null);
                  setCreationStep(0);
                } else {
                  // Go to previous step
                  setCreationStep(Math.max(0, creationStep - 1));
                }
                scrollToTop();
              }}
              className={themeClasses.button}
            >
              <ChevronLeft className="w-4 h-4 mr-2 inline" />
              {creationStep === 0 ? 'Back to Menu' : 'Previous'}
            </button>
            
            {creationStep < 4 && (
              <button
                onClick={() => {
                  setCreationStep(Math.min(4, creationStep + 1));
                  scrollToTop();
                }}
                className={themeClasses.button}
                disabled={
                  (creationStep === 0 && !newCharacter.faction) ||
                  (creationStep === 1 && newCharacter.faction === 'shifter' && !factionChangeCreationMode && !newCharacter.selectedChangingBreed) ||
                  (creationStep === 1 && newCharacter.faction !== 'wraith' && newCharacter.faction !== 'human' && !newCharacter.subfaction) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction !== 'sorcerer' && newCharacter.subfaction !== 'faithful' && newCharacter.subfaction !== 'claimed_drone' && newCharacter.subfaction !== 'claimed_fomori' && newCharacter.subfaction !== 'claimed_gorgon' && newCharacter.subfaction !== 'commoner' && newCharacter.subfaction !== 'ghoul' && newCharacter.subfaction !== 'kinfolk' && !newCharacter.subfaction) ||
                  (creationStep === 1 && newCharacter.faction === 'wraith' && (newCharacter.innateTreeIds.length !== 3 || !newCharacter.shadowArchetype || !newCharacter.selectedThorn || !newCharacter.legion || newCharacter.selectedPassions.length !== 2)) ||
                  (creationStep === 1 && newCharacter.faction === 'vampire' && newCharacter.subfaction === 'caitiff' && newCharacter.innateTreeIds.length !== 3) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' && !(
                    (newCharacter.innateTreeIds.filter(id => ['animal','body','curse','healer','mind','patterns','perception','protection','spirit','warrior'].includes(id)).length === 2 &&
                     newCharacter.innateTreeIds.filter(id => gameData.powerTrees.find(t => t.tree_id === id)?.group === 'fallen_path').length === 0) ||
                    (newCharacter.innateTreeIds.filter(id => gameData.powerTrees.find(t => t.tree_id === id)?.group === 'fallen_path').length === 1 &&
                     newCharacter.innateTreeIds.filter(id => ['animal','body','curse','healer','mind','patterns','perception','protection','spirit','warrior'].includes(id)).length === 0)
                  )) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'faithful' && newCharacter.innateTreeIds.length !== 1) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_drone' && newCharacter.innateTreeIds.length !== 3) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_fomori' && newCharacter.innateTreeIds.length !== 1) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'claimed_gorgon' && newCharacter.innateTreeIds.length !== 1) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'commoner' && newCharacter.innateTreeIds.length !== 1) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'ghoul' && newCharacter.innateTreeIds.length === 0) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'kinfolk' && newCharacter.innateTreeIds.length === 0) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.claimedStatus === 'fomori' && !newCharacter.selectedFomoriTree) ||
                  (creationStep === 1 && (newCharacter.subfaction?.includes('claimed') || newCharacter.claimedStatus) && !newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement')) ||
                  (creationStep === 1 && newCharacter.faction === 'shifter' && newCharacter.subfaction === 'black_spiral_dancer' && !newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement' && nerf.source === 'black_spiral_dancer')) ||
                  (creationStep === 1 && newCharacter.faction === 'shifter' && newCharacter.subfaction === 'fallen_fera' && !newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement' && nerf.source === 'fallen_fera')) ||
                  (creationStep === 1 && isFallenFera2026(newCharacter) && (!FALLEN_FERA_2026.originalTribes.includes(newCharacter.fallenFeraOriginalTribe) || newCharacter.innateTreeIds.filter(id => ['corruption', 'cunning', 'defiling', 'fear', 'madness_wyrm', 'strength'].includes(id)).length !== 1)) ||
                  (creationStep === 1 && newCharacter.faction === 'shifter' && (!newCharacter.breed || !isBreedAvailableForTribe(newCharacter.subfaction, newCharacter.breed))) ||
                  (creationStep === 1 && isAnanasi2026(newCharacter) && (!ANANASI_2026.breeds.includes(newCharacter.breed) || !ANANASI_2026.roles.includes(newCharacter.auspice) || !ANANASI_2026.aspects.includes(newCharacter.ananasiAspect) || !ANANASI_STARTING_RANKS.includes(newCharacter.rank))) ||
                  (creationStep === 1 && isBastet2026(newCharacter) && (!BASTET_2026.breeds.includes(newCharacter.breed) || !BASTET_2026.roles.includes(newCharacter.auspice) || !BASTET_STARTING_RANKS.includes(newCharacter.rank))) ||
                  (creationStep === 1 && isGrondr2026(newCharacter) && (!GRONDR_2026.breeds.includes(newCharacter.breed) || !GRONDR_2026.baneTrees.includes(newCharacter.grondrBaneTree) || !GRONDR_STARTING_RANKS.includes(newCharacter.rank))) ||
                  (creationStep === 1 && isGurahl2026(newCharacter) && (!GURAHL_2026.breeds.includes(newCharacter.breed) || !GURAHL_2026.auspices.includes(newCharacter.auspice) || !GURAHL_2026.tribes[newCharacter.gurahlTribe] || !GURAHL_STARTING_RANKS.includes(newCharacter.rank) || !getGurahlAuspiceStatus(newCharacter).valid)) ||
                  (creationStep === 1 && isCorax2026(newCharacter) && (!CORAX_2026.breeds.includes(newCharacter.breed) || !CORAX_2026.solarPhases.includes(newCharacter.auspice) || !CORAX_2026.archetypes[newCharacter.coraxArchetype] || !CORAX_STARTING_RANKS.includes(newCharacter.rank))) ||
                  (creationStep === 1 && isRatkin2026(newCharacter) && (!RATKIN_2026.breeds.includes(newCharacter.breed) || !RATKIN_STARTING_RANKS.includes(newCharacter.rank) || (String(newCharacter.rank) !== '0' && (!RATKIN_2026.aspects.includes(newCharacter.auspice) || !newCharacter.selfNerfs?.some(nerf => nerf.source === 'ratkin'))) || (String(newCharacter.rank) === '0' && !newCharacter.selfNerfs?.some(nerf => nerf.source === 'ratkin')))) ||
                  (creationStep === 1 && newCharacter.faction === 'shifter' && ['natus', 'bastet_natus'].includes(newCharacter.breed) && !newCharacter.selfNerfs.some(nerf => nerf.source === 'natus')) ||
                  (creationStep === 1 && newCharacter.faction === 'shifter' && !newCharacter.rank) ||
                  (creationStep === 1 && !factionChangeCreationMode && newCharacter.faction === 'shifter' && GAROU_TRIBES.has(newCharacter.subfaction) && !GAROU_STARTING_RANKS.includes(newCharacter.rank)) ||
                  (creationStep === 1 && newCharacter.faction === 'vampire' && newCharacter.subfaction === 'malkavian' && !newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement' && nerf.source === 'malkavian')) ||
                  (creationStep === 1 && newCharacter.faction === 'human' && newCharacter.subfaction === 'sorcerer' && (newCharacter.innateTreeIds.includes('madness') || newCharacter.innateTreeIds.includes('ruin')) && !newCharacter.selfNerfs.some(nerf => nerf.type === 'derangement' && (nerf.source === 'madness_tree' || nerf.source === 'ruin_tree')))
                }
              >
                Next
                <ChevronRight className="w-4 h-4 ml-2 inline" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Character Management
  const renderCharacterManagement = () => (
    <div className={`min-h-screen ${themeClasses.base}`}>
      <div className="w-full max-w-6xl mx-auto px-2 py-4 sm:px-4 sm:py-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-5 space-y-3 sm:space-y-0">
          <h2 className="text-2xl sm:text-3xl font-bold">Character Management</h2>
          <div className="flex items-center space-x-2 sm:space-x-4">
            {characters.length > 0 && (
              <div className="text-right">
                <div className="text-sm text-gray-400">Total Characters</div>
                <div className="text-lg font-bold">{characters.length}</div>
              </div>
            )}
            <button
              onClick={() => {
                setCurrentMode('menu');
                scrollToTop();
              }}
              className={themeClasses.button}
            >
              <Home className="w-4 h-4 mr-2 inline" />
              Back to Menu
            </button>
          </div>
        </div>

        {/* Search and Filter Controls */}
        <div className={`${themeClasses.card} p-3 mb-4 sm:mb-5`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className={themeClasses.label}>Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={themeClasses.input + ' pl-10'}
                  placeholder="Search characters..."
                />
              </div>
            </div>
            <div>
              <label className={themeClasses.label}>Filter by Faction</label>
              <select
                value={filterFaction}
                onChange={(e) => setFilterFaction(e.target.value)}
                className={themeClasses.input}
              >
                <option value="">All Factions</option>
                {gameData.factions.map(faction => (
                  <option key={faction.faction_id} value={faction.faction_id}>
                    {faction.faction_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={themeClasses.label}>Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={themeClasses.input}
              >
                <option value="name">Name</option>
                <option value="faction">Faction</option>
                <option value="xp">Available XP</option>
                <option value="created">Date Created</option>
                <option value="modified">Last Modified</option>
              </select>
            </div>

          </div>
        </div>

        {/* Character Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {filteredAndSortedCharacters.map((character) => (
            <div key={character._id || character.id} className={`${themeClasses.card} p-3 sm:p-4 lg:p-5 hover:shadow-lg transition-all`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-xl font-bold">{character.name || 'Unnamed Character'}</h3>
                  <p className={themeClasses.text}>{character.player || ''}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      setCurrentCharacterIndex(characters.indexOf(character));
                      setCurrentMode('character');
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded font-medium text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleCloneCharacter(character)}
                    title="Duplicate character"
                    className="text-gray-400 hover:text-gray-200 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={createMobileOptimizedHandler(() => exportCharacter(character, 'pdf'))}
                    className="text-green-400 hover:text-green-300 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center touch-manipulation"
                    style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteCharacter(character._id || character.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Faction:</span>
                  <span className="capitalize">{isAnanasi2026(character) ? 'Ananasi [Shifter]' : isBastet2026(character) ? 'Bastet [Shifter]' : isGrondr2026(character) ? 'Grondr [Shifter]' : isGurahl2026(character) ? 'Gurahl [Shifter]' : isRatkin2026(character) ? 'Ratkin [Shifter]' : isCorax2026(character) ? 'Corax [Shifter]' : formatDisplayText(character.faction || '')}</span>
                </div>
                {character.faction === 'wraith' ? (
                  <>
                    <div className="flex justify-between">
                      <span>Legion:</span>
                      <span className="capitalize">{formatDisplayText(character.legion || '—')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Guild:</span>
                      <span className="capitalize">{formatDisplayText(character.guild || '—')}</span>
                    </div>
                    {character.stats?.virtue >= 10 && (
                      <div className="flex justify-between">
                        <span>Specter:</span>
                        <span className="text-red-400 font-semibold">Yes</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span>Subfaction:</span>
                    <span className="capitalize">{formatDisplayText(character.subfaction || '')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Available XP:</span>
                  <span>{character.totalXP || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Check-ins:</span>
                  <span>{character.checkInCount || 0}</span>
                </div>
              </div>

              {character.validationErrors?.length > 0 && (
                <div className="mt-3 p-2 bg-red-900 rounded text-red-300 text-sm">
                  <AlertCircle className="w-4 h-4 inline mr-1" />
                  {character.validationErrors.length} validation error(s)
                </div>
              )}
            </div>
          ))}
        </div>

        {filteredAndSortedCharacters.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-2" />
            <h3 className="text-xl font-bold mb-2">No Characters Found</h3>
            <p className={themeClasses.text}>Try adjusting your search or filter criteria</p>
          </div>
        )}
      </div>
    </div>
  );

  // Character View/Edit
  const renderCharacterView = () => {
    const character = characters[currentCharacterIndex];
    if (!character) return null;

    // Self Nerf Form Component
    const SelfNerfForm = ({ character, onUpdate }) => {
      const [selectedType, setSelectedType] = useState(null);
      const [showDerangementSubmenu, setShowDerangementSubmenu] = useState(false);

      const selfNerfCategories = {
        derangement: [
          'Amnesia', 'Aphasia', 'Melancholia', 'Delusional', 'Masochism',
          'Megalomania', 'Multiple Personality Disorder', 'Obsessive Compulsion',
          'Paranoia', 'Regression', 'Schizophrenia', 'Synesthesia'
        ],
        flaw: [
          'Deranged', 'Fragile', 'Hemophilia', 'Horns', 'Lame', 'Mute',
          'No Claws', 'Puny', 'Restricted Form (Shifter Only)', 'Tail',
          'Withered Arm', 'Weak Musculature (Shifter Only)'
        ],
        mutation: [
          'Mutation - Describe your own physical alteration'
        ],
        permataint: [
          'Permataint'
        ]
      };

      const addSelfNerf = async (type, category, derangementName = null) => {
        let name = category;
        let description = `Character has the ${category.toLowerCase()} ${type}.`;
        
        // Special handling for Deranged flaw
        if (category === 'Deranged' && derangementName) {
          name = `Deranged - ${derangementName}`;
          description = `Character has the Deranged flaw, specifically manifesting as ${derangementName}.`;
        }
        
        // Special handling for Mutation
        if (type === 'mutation') {
          const mutationDescription = prompt(
            'Describe your mutation (physical alteration from supernatural forces):\n\n' +
            'Examples: Extra eyes, chitinous shell, acidic blood, additional limb, etc.'
          );
          
          if (!mutationDescription || !mutationDescription.trim()) {
            alert('Mutation description is required.');
            return;
          }
          
          name = 'Mutation';
          description = mutationDescription.trim();
        }

        const selfNerfToAdd = {
          type: type,
          category: category,
          name: name,
          description: description,
          id: Date.now() + Math.random(),
          dateAdded: new Date().toISOString()
        };

        const updatedCharacter = {
          ...character,
          selfNerfs: [...(character.selfNerfs || []), selfNerfToAdd]
        };

        await updateCurrentCharacter(updatedCharacter);
        
        // Reset selections
        setSelectedType(null);
        setShowDerangementSubmenu(false);
        
        alert(`${type.charAt(0).toUpperCase() + type.slice(1)} "${name}" added successfully!`);
      };

      const handleFlawClick = (flaw) => {
        if (flaw === 'Deranged') {
          setShowDerangementSubmenu(true);
        } else {
          addSelfNerf('flaw', flaw);
        }
      };

      return (
        <div className="space-y-6">
          {/* Type Selection */}
          {!selectedType && (
            <div>
              <h4 className="text-lg font-bold mb-3 text-gray-300">Select Limitation Type</h4>
              <div className="grid md:grid-cols-4 gap-4">
                <button
                  onClick={() => setSelectedType('derangement')}
                  className="p-4 rounded-lg border-2 border-blue-500 bg-blue-500 bg-opacity-10 hover:bg-blue-500 hover:bg-opacity-20 transition-all text-center hover:scale-105"
                >
                  <div className="text-3xl mb-2">🧠</div>
                  <h5 className="font-bold text-blue-300">Derangements</h5>
                  <p className="text-sm text-gray-400 mt-1">Mental alterations from supernatural forces</p>
                </button>
                
                <button
                  onClick={() => setSelectedType('flaw')}
                  className="p-4 rounded-lg border-2 border-red-500 bg-red-500 bg-opacity-10 hover:bg-red-500 hover:bg-opacity-20 transition-all text-center hover:scale-105"
                >
                  <div className="text-3xl mb-2">⚡</div>
                  <h5 className="font-bold text-red-300">Flaws</h5>
                  <p className="text-sm text-gray-400 mt-1">Physical alterations to your body</p>
                </button>
                
                <button
                  onClick={() => setSelectedType('mutation')}
                  className="p-4 rounded-lg border-2 border-yellow-500 bg-yellow-500 bg-opacity-10 hover:bg-yellow-500 hover:bg-yellow-500 hover:bg-opacity-20 transition-all text-center hover:scale-105"
                >
                  <div className="text-3xl mb-2">🧬</div>
                  <h5 className="font-bold text-yellow-300">Mutations</h5>
                  <p className="text-sm text-gray-400 mt-1">Bane-induced physical changes</p>
                </button>
                
                <button
                  onClick={() => setSelectedType('permataint')}
                  className="p-4 rounded-lg border-2 border-purple-500 bg-purple-500 bg-opacity-10 hover:bg-purple-500 hover:bg-opacity-20 transition-all text-center hover:scale-105"
                >
                  <div className="text-3xl mb-2">🔮</div>
                  <h5 className="font-bold text-purple-300">Permataint</h5>
                  <p className="text-sm text-gray-400 mt-1">Lasting supernatural corruption</p>
                </button>
              </div>
            </div>
          )}

          {/* Category Selection */}
          {selectedType && !showDerangementSubmenu && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-bold text-gray-300">
                  Select {selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}
                </h4>
                <button
                  onClick={() => setSelectedType(null)}
                  className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm"
                >
                  ← Back
                </button>
              </div>
              
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-3">
                {selfNerfCategories[selectedType]?.map(category => (
                  <button
                    key={category}
                    onClick={() => selectedType === 'flaw' ? handleFlawClick(category) : addSelfNerf(selectedType, category)}
                    className={`p-3 rounded-lg border-2 transition-all text-left hover:scale-105 ${
                      selectedType === 'derangement' 
                        ? 'border-blue-500 bg-blue-500 bg-opacity-10 hover:bg-blue-500 hover:bg-opacity-20'
                        : selectedType === 'flaw'
                        ? 'border-red-500 bg-red-500 bg-opacity-10 hover:bg-red-500 hover:bg-opacity-20'
                        : selectedType === 'mutation'
                        ? 'border-yellow-500 bg-yellow-500 bg-opacity-10 hover:bg-yellow-500 hover:bg-opacity-20'
                        : 'border-purple-500 bg-purple-500 bg-opacity-10 hover:bg-purple-500 hover:bg-purple-500 hover:bg-opacity-20'
                    }`}
                  >
                    <div className={`font-bold text-sm ${
                      selectedType === 'derangement' ? 'text-blue-300' :
                      selectedType === 'flaw' ? 'text-red-300' : 
                      selectedType === 'mutation' ? 'text-yellow-300' : 'text-purple-300'
                    }`}>
                      {category}
                    </div>
                    {category === 'Deranged' && (
                      <div className="text-xs text-gray-400 mt-1">Click to select derangement →</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Derangement Submenu for Deranged Flaw */}
          {showDerangementSubmenu && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-bold text-gray-300">Select Derangement for Deranged Flaw</h4>
                <button
                  onClick={() => setShowDerangementSubmenu(false)}
                  className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-sm"
                >
                  ← Back to Flaws
                </button>
              </div>
              
              <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-3">
                {selfNerfCategories.derangement.map(derangement => (
                  <button
                    key={derangement}
                    onClick={() => addSelfNerf('flaw', 'Deranged', derangement)}
                    className="p-3 rounded-lg border-2 border-orange-500 bg-orange-500 bg-opacity-10 hover:bg-orange-500 hover:bg-opacity-20 transition-all text-left hover:scale-105"
                  >
                    <div className="font-bold text-sm text-orange-300">{derangement}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    };

    return (
      <div className={`min-h-screen ${themeClasses.base}`}>
        <div className="w-full max-w-6xl mx-auto px-2 py-4 sm:px-4 sm:py-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-5 space-y-3 sm:space-y-0">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold">{character.name}</h2>
              <p className={themeClasses.text}>{character.player} • {isAnanasi2026(character) ? 'Ananasi [Shifter]' : isBastet2026(character) ? 'Bastet [Shifter]' : isGrondr2026(character) ? 'Grondr [Shifter]' : isGurahl2026(character) ? 'Gurahl [Shifter]' : isRatkin2026(character) ? 'Ratkin [Shifter]' : isCorax2026(character) ? 'Corax [Shifter]' : character.faction}{
                character.faction === 'wraith'
                  ? [
                      character.legion,
                      character.guild,
                      character.stats?.virtue >= 10 ? 'Specter' : null
                    ].filter(Boolean).map(s => ` · ${s === 'Specter' ? s : formatDisplayText(s)}`).join('')
                  : character.subfaction ? ` · ${formatDisplayText(character.subfaction)}` : ''
              }</p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="text-right">
                <div className="text-sm text-gray-400">Available XP</div>
                <div className="text-lg font-bold">{character.totalXP}</div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setCurrentMode('management')}
                  className={themeClasses.button}
                >
                  <ChevronLeft className="w-4 h-4 mr-2 inline" />
                  Back
                </button>
              <button
                onClick={createMobileOptimizedHandler(() => exportCharacter(character, 'pdf'))}
                className={`${themeClasses.button} min-h-[44px] touch-manipulation`}
                style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
              >
                <Download className="w-4 h-4 mr-2 inline" />
                Export
              </button>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    // Perform check-in
                    const xpEntry = {
                      timestamp: new Date().toISOString(),
                      type: 'gain',
                      amount: 3,
                      reason: 'Regular check-in',
                      previousTotal: character.totalXP,
                      newTotal: character.totalXP + 3
                    };
                    
                    const updated = {
                      ...character,
                      checkInCount: character.checkInCount + 1,
                      totalXP: character.totalXP + 3, // Base 3 XP per check-in
                      xpHistory: [...(character.xpHistory || []), xpEntry],
                      lastModified: new Date().toISOString()
                    };
                    await updateCurrentCharacter(updated);
                  }}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-medium"
                >
                  <CheckCircle className="w-4 h-4 mr-2 inline" />
                  Check In (+3 XP)
                </button>
                
                {/* Check-in XP Activities Dropdown */}
                <div className="relative checkin-dropdown">
                  <button
                    onClick={() => setShowCheckInDropdown(!showCheckInDropdown)}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                    type="button"
                  >
                    📋
                  </button>
                  
                  {showCheckInDropdown && (
                    <div className="absolute right-0 top-full mt-1 w-64 bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-10">
                      <div className="p-3">
                        <h4 className="font-bold text-sm mb-2 text-green-400">Check-in + Activities</h4>
                        <p className="text-xs text-gray-400 mb-2">Base check-in (3 XP) + selected activities</p>
                        
                        <div className="space-y-2">
                          {commonXpActivities.map((activity, index) => (
                            <label key={index} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-700 p-1 rounded">
                              <input
                                type="checkbox"
                                checked={selectedCheckInActivities.some(sel => sel.name === activity.name)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedCheckInActivities(prev => [...prev, activity]);
                                  } else {
                                    setSelectedCheckInActivities(prev => prev.filter(sel => sel.name !== activity.name));
                                  }
                                }}
                                className="text-green-500"
                              />
                              <span className="flex-1 text-sm">{activity.name}</span>
                              <span className="text-xs text-green-400">{activity.xp} XP</span>
                            </label>
                          ))}
                        </div>
                        
                        <div className="mt-3 pt-2 border-t border-gray-600">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">Total XP:</span>
                            <span className="text-sm text-green-400">
                              {3 + selectedCheckInActivities.reduce((total, activity) => total + activity.xp, 0)} XP
                            </span>
                          </div>
                          <div className="text-xs text-gray-400 mb-2">
                            Base check-in (3) + Activities ({selectedCheckInActivities.reduce((total, activity) => total + activity.xp, 0)})
                          </div>
                          
                          <div className="flex gap-2">
                            <button
                              onClick={async () => {
                                const additionalXp = selectedCheckInActivities.reduce((total, activity) => total + activity.xp, 0);
                                const totalXp = 3 + additionalXp;
                                
                                const activities = selectedCheckInActivities.length > 0 
                                  ? ' + ' + selectedCheckInActivities.map(activity => `${activity.name} (${activity.xp} XP)`).join(', ')
                                  : '';
                                
                                const xpEntry = {
                                  timestamp: new Date().toISOString(),
                                  type: 'gain',
                                  amount: totalXp,
                                  reason: `Check-in (3 XP)${activities}`,
                                  previousTotal: character.totalXP,
                                  newTotal: character.totalXP + totalXp
                                };
                                
                                const updated = {
                                  ...character,
                                  checkInCount: character.checkInCount + 1,
                                  totalXP: character.totalXP + totalXp,
                                  xpHistory: [...(character.xpHistory || []), xpEntry],
                                  lastModified: new Date().toISOString()
                                };
                                
                                await updateCurrentCharacter(updated);
                                
                                setSelectedCheckInActivities([]);
                                setShowCheckInDropdown(false);
                              }}
                              className="flex-1 px-2 py-1 rounded text-xs font-medium bg-green-600 hover:bg-green-700 text-white"
                            >
                              Check In
                            </button>
                            
                            <button
                              onClick={() => setSelectedCheckInActivities([])}
                              className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-xs font-medium"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </div>
            </div>
          </div>

          {/* ── Freebie XP Wizard (shown until freebieWizardComplete) ── */}
          {character.freebieWizardComplete === false ? (
            <div className="space-y-4 pb-6">
              {/* XP counter banner */}
              <div className={`${themeClasses.card} p-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold">Spend Your Freebie XP</h3>
                    <p className="text-sm text-gray-400 mt-1">
                      All 27 freebie XP must be allocated now. Any unspent XP is <span className="text-red-400 font-semibold">permanently lost</span> — freebie points cannot be saved for later advancement.
                    </p>
                  </div>
                  <div className="text-center min-w-[80px]">
                    <div className={`text-4xl font-bold ${character.totalXP === 0 ? 'text-green-400' : 'text-yellow-300'}`}>
                      {character.totalXP}
                    </div>
                    <div className="text-xs text-gray-400 uppercase tracking-wide">XP Left</div>
                  </div>
                </div>
                {character.totalXP === 0 && (
                  <div className="mt-3 p-2 bg-green-900 bg-opacity-50 rounded border border-green-600 text-green-300 text-sm text-center">
                    ✅ All freebie XP spent — click <strong>Finalize Character</strong> below.
                  </div>
                )}
              </div>

              {/* Wizard sub-tabs */}
              <div className="flex gap-1 border-b border-gray-700">
                {[
                  { key: 'powers', label: 'Powers' },
                  { key: 'merits', label: 'Merits' },
                  { key: 'lores', label: 'Lores' },
                  { key: 'stats', label: 'Stats' },
                  { key: 'coin', label: 'Starting Coin' },
                  { key: 'items', label: 'Buy Items' },
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setFreebieWizardTab(key)}
                    className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                      freebieWizardTab === key
                        ? 'text-blue-400 border-blue-400'
                        : 'text-gray-400 border-transparent hover:text-gray-200 hover:border-gray-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* ── Powers tab ── */}
              {freebieWizardTab === 'powers' && (() => {
                const innateTreeIds = character.faction === 'human' && character.subfaction === 'ghoul' &&
                  (!character.innateTreeIds || !character.innateTreeIds.includes('celerity'))
                  ? ['celerity', 'fortitude', 'potence']
                  : (character.innateTreeIds || []);

                const isOriginalSubfactionTree = (origSubfaction) => {
                  if (!origSubfaction) return () => false;
                  const subfactionGroups = {
                    vampire: ['clan_innate', 'common', 'thaumaturgy'],
                    shifter: ['auspice', 'breed', 'tribe_gift', 'fera_gift'],
                    wraith: ['arcanos', 'dark_arcanos'],
                    human: ['sorcerer', 'fellowship', 'fallen_path', 'talent', 'bounty'],
                  };
                  return (tree) => {
                    const factionMap = { assamite: 'vampire', baali: 'vampire', brujah: 'vampire', caitiff: 'vampire', cappadocian: 'vampire', gangrel: 'vampire', giovanni: 'vampire', lamia: 'vampire', lasombra: 'vampire', malkavian: 'vampire', nosferatu: 'vampire', ravnos: 'vampire', salubri_healer: 'vampire', salubri_warrior: 'vampire', toreador: 'vampire', tremere: 'vampire', tzimisce: 'vampire', ventrue: 'vampire', corax: 'shifter', ceilican: 'shifter', garou: 'shifter', nuwisha: 'shifter', ratkin: 'shifter', rokea: 'shifter' };
                    const origFaction = factionMap[origSubfaction] || 'human';
                    const allowedGroups = subfactionGroups[origFaction] || [];
                    return allowedGroups.includes(tree.group) && !character.innateTreeIds.includes(tree.tree_id);
                  };
                };

                const factionTrees = gameData.powerTrees.filter(tree => {
                  if (ST_ONLY_TREES.has(tree.tree_id)) return false;
                  if (character.faction === 'shifter') return canShareShifterTree(character, tree);
                  if (character.faction === 'human' && character.subfaction === 'kinfolk') return tree.faction === 'shifter';
                  if (character.faction === 'human' && character.subfaction === 'sorcerer') return tree.group === 'sorcerer' || tree.group === 'fellowship' || tree.group === 'fallen_path';
                  if (character.faction === 'human' && character.subfaction === 'faithful') return innateTreeIds.includes(tree.tree_id);
                  if (character.faction === 'human' && character.subfaction === 'ghoul') return tree.faction === 'vampire';
                  if (character.faction === 'human' && character.subfaction === 'claimed_drone') return tree.group === 'claimed_drone' || isOriginalSubfactionTree(character.originalSubfaction)(tree);
                  if (character.faction === 'human' && character.subfaction === 'claimed_fomori') return tree.group === 'claimed_fomori' || isOriginalSubfactionTree(character.originalSubfaction)(tree);
                  if (character.faction === 'human' && character.subfaction === 'claimed_gorgon') return tree.group === 'claimed_gorgon' || isOriginalSubfactionTree(character.originalSubfaction)(tree);
                  if (character.faction === 'human' && character.subfaction === 'commoner') return tree.group === 'talent';
                  return tree.faction === character.faction;
                }).filter(tree => !innateTreeIds.includes(tree.tree_id));

                const LORE_REQUIRED_GROUPS = new Set(['clan_innate', 'tribe_gift', 'fera_gift']);
                const CORRUPT_GROUPS = new Set(['wyrm_gift', 'dark_arcanos', 'dark_thaumaturgy', 'fallen_path', 'claimed_drone', 'claimed_fomori', 'claimed_gorgon']);
                const CORRUPT_NOTES = {
                  fallen_path: '⚠️ Requires Demon Patron (3/6/9 XP)',
                  dark_thaumaturgy: '⚠️ Requires Demon Patron (3/6/9 XP)',
                  wyrm_gift: '⚠️ Wyrm Corruption (3/6/9 XP)',
                  dark_arcanos: '⚠️ Dark Arcanoi — Specter path (3/6/9 XP)',
                  claimed_drone: '⚠️ Claimed (Drone) powers (3/6/9 XP)',
                  claimed_fomori: '⚠️ Claimed (Fomori) powers (3/6/9 XP)',
                  claimed_gorgon: '⚠️ Claimed (Gorgon) powers (3/6/9 XP)',
                };
                // Maps tree_id → correct clan/tribe lore name
                const TREE_LORE_NAME = {
                  daimoinon: 'Baali Lore', dementation: 'Malkavian Lore', deimos: 'Lamia Lore',
                  mortis: 'Cappadocian Lore', necromancy: 'Giovanni Lore', obtenebration: 'Lasombra Lore',
                  protean: 'Gangrel Lore', quietus: 'Assamite Lore',
                  valeren_healer: 'Salubri Lore', valeren_warrior: 'Salubri Lore',
                  vicissitude: 'Tzimisce Lore',
                  black_fury_gift: 'Black Fury Lore', bone_gnawer_gift: 'Bone Gnawer Lore',
                  child_of_gaia_gift: 'Child of Gaia Lore', fenrir_gift: 'Fenrir Lore',
                  fianna_gift: 'Fianna Lore', red_talon_gift: 'Red Talon Lore',
                  shadow_lord_gift: 'Shadow Lord Lore', silent_strider_gift: 'Silent Strider Lore',
                  silver_fang_gift: 'Silver Fang Lore', warder_of_man_gift: 'Warder of Man Lore',
                  ananasi_gift: 'Ananasi Lore', bagheera_gift: 'Bagheera Lore',
                  bubasti_gift: 'Bubasti Lore', ceilican_gift: 'Ceilican Lore',
                  corax_gift: 'Corax Lore', swara_gift: 'Swara Lore', ratkin_gift: 'Ratkin Lore',
                  abombwe: 'Laibon Lore', spiritus: 'Ahrimanes Lore', ogham: 'Lhiannan Lore',
                  serpentis: 'The Senate Lore', mytherceria: 'Kiasyd Lore',
                  khan_gift: 'Khan Lore', simba_gift: 'Simba Lore', gurahl_gift: 'Gurahl Lore',
                  mokole_gift: 'Mokolé Lore', nagah_gift: 'Nagah Lore', rokea_gift: 'Rokea Lore',
                  umfalla: 'Gurahl Lore',
                };
                // Per-tree warnings for specific disciplines with side effects
                const TREE_WARNINGS = {
                  daimoinon: { color: 'red', note: '🩸 Permanently Taints you — learning this discipline marks you as infernally corrupted.' },
                  dementation: { color: 'yellow', note: '⚠️ Gives a Derangement — each level learned requires you to take or already have a Derangement.' },
                  valeren_healer: { color: 'yellow', note: '👁️ Requires third-eye makeup — must be visible to use any Valeren Healer power.' },
                  valeren_warrior: { color: 'yellow', note: '👁️ Requires third-eye makeup — must be visible to use any Valeren Warrior power.' },
                  ogham: { color: 'yellow', note: '⚠️ Gaining any power in this tree applies the Lhiannan bloodline weakness.' },
                };
                // Visceratika, Mytherceria, Nagah cannot be learned — clan/innate-only or NPC-only
                const UNLEARNABLE = new Set(['visceratika', 'mytherceria', 'nagah_gift']);
                const renderTree = (treeId, isInnate) => {
                  const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                  if (!tree) return null;
                  if (!isInnate && UNLEARNABLE.has(treeId)) return null;
                  const currentLevels = character.powers[treeId] || {};
                  const allLearned = currentLevels[1] && currentLevels[2] && currentLevels[3];
                  if (allLearned) return null;
                  const needsLore = !isInnate && !isAnanasi2026(character) && LORE_REQUIRED_GROUPS.has(tree.group);
                  const loreName = TREE_LORE_NAME[treeId] || `${tree.tree_name} Lore`;
                  const isCorrupt = CORRUPT_GROUPS.has(tree.group) && !isGrondrInnateBane(character, tree.tree_id);
                  const treeWarning = TREE_WARNINGS[treeId];
                  const isRedWarning = treeWarning?.color === 'red';
                  return (
                    <div key={treeId} className={`p-3 rounded-lg border ${
                      isCorrupt || isRedWarning
                        ? 'border-red-700 bg-red-900 bg-opacity-20'
                        : themeClasses.card
                    }`}>
                      <div className={`font-bold mb-1 capitalize ${isCorrupt || isRedWarning ? 'text-red-400' : ''}`}>{tree.tree_name}</div>
                      {isGrondrInnateBane(character, treeId) && (
                        <div className="text-xs text-green-400 mb-2">Bane Charm (Innate Bane): not corrupt. May be used tainted or untainted.</div>
                      )}
                      {isCorrupt && CORRUPT_NOTES[tree.group] && (
                        <div className="text-xs text-red-400 mb-2 font-medium">{CORRUPT_NOTES[tree.group]}</div>
                      )}
                      {treeWarning && (
                        <div className={`text-xs mb-2 font-medium ${treeWarning.color === 'red' ? 'text-red-400' : 'text-yellow-400'}`}>
                          {treeWarning.note}
                        </div>
                      )}
                      {needsLore && (
                        <div className="text-xs text-yellow-400 mb-2">
                          ⚠️ Requires <span className="font-semibold">{loreName}</span>
                        </div>
                      )}
                      <div className="space-y-2">
                        {[1, 2, 3].map(level => {
                          const hasLevel = currentLevels[level];
                          const canLearn = canLearnPower(character, treeId, level);
                          const isRedundant = isRedundantPower(character, treeId, level);
                          const cost = isRedundant ? 0 : calculateXPCost(character, 'power', treeId, level);
                          const canAfford = character.totalXP >= cost;
                          const powers = tree[`level${level}_powers`]?.split('|') || [];
                          if (hasLevel) {
                            return (
                              <div key={level} className="flex items-start gap-2 p-2 rounded bg-green-500 bg-opacity-10 border border-green-500 border-opacity-40">
                                <span className="text-green-400 text-xs mt-0.5">✓</span>
                                <div className="text-xs">
                                  <span className="font-medium">Lv{level}:</span> {powers.join(', ')}
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div key={level} className={`flex items-start justify-between gap-2 p-2 rounded border ${
                              canLearn && canAfford ? 'border-blue-500 border-opacity-50 bg-blue-500 bg-opacity-5' : 'border-gray-700 opacity-60'
                            }`}>
                              <div className="text-xs flex-1">
                                <span className="font-medium text-gray-300">Lv{level}:</span> {powers.join(', ')}
                                {!canLearn && <div className="text-yellow-500 mt-0.5">{tree.faction === 'shifter' && (character.faction === 'shifter' || character.subfaction === 'kinfolk') ? 'Gift levels must follow the pyramid' : `Must learn level ${level - 1} first`}</div>}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`text-xs font-bold ${
                                  cost === 0 ? 'text-green-400' : canAfford ? 'text-blue-300' : 'text-red-400'
                                }`}>{cost === 0 ? 'FREE' : `${cost} XP`}</span>
                                <button
                                  onClick={async () => {
                                    const updated = advanceCharacter(character, { type: 'power', itemId: treeId, level, cost });
                                    await updateCurrentCharacter(updated);
                                  }}
                                  disabled={!canLearn || !canAfford}
                                  className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded"
                                >Learn</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                };

                const GROUP_ORDER = ['common','breed','auspice','arcanos','thaumaturgy','sorcerer','fellowship','bounty','talent','clan_innate','tribe_gift','fera_gift','fallen_path','wyrm_gift','dark_arcanos','dark_thaumaturgy','claimed_drone','claimed_fomori','claimed_gorgon'];
                const GROUP_LABELS = { common:'Common Powers', breed:'Breed Gifts', auspice:'Auspice Gifts', arcanos:'Arcanoi', thaumaturgy:'Thaumaturgy', sorcerer:'Sorcerer Trees', fellowship:'Fellowship Trees', bounty:'Bounty Trees', talent:'Talent Trees', clan_innate:'Clan Disciplines (Lore Required)', tribe_gift:'Tribe Gifts (Lore Required)', fera_gift:'Fera Gifts (Lore Required)', fallen_path:'Fallen Paths', wyrm_gift:'Wyrm Gifts', dark_arcanos:'Dark Arcanoi', dark_thaumaturgy:'Dark Thaumaturgy', claimed_drone:'Claimed (Drone)', claimed_fomori:'Claimed (Fomori)', claimed_gorgon:'Claimed (Gorgon)' };

                const groupedFactionTrees = factionTrees
                  .slice()
                  .sort((a, b) => a.tree_name.localeCompare(b.tree_name))
                  .reduce((acc, tree) => {
                    const g = tree.group || 'common';
                    if (!acc[g]) acc[g] = [];
                    acc[g].push(tree);
                    return acc;
                  }, {});

                return (
                  <div className="space-y-4">
                    {innateTreeIds.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-green-400 mb-2">Innate Trees (3/6/9 XP)</h4>
                        <div className="space-y-3">{innateTreeIds.map(id => renderTree(id, true))}</div>
                      </div>
                    )}
                    {Object.keys(groupedFactionTrees).length > 0 && (
                      <div className="space-y-5">
                        {GROUP_ORDER.filter(g => groupedFactionTrees[g])
                          .map(g => (
                            <div key={g}>
                              <h4 className={`text-sm font-semibold mb-2 ${LORE_REQUIRED_GROUPS.has(g) ? 'text-yellow-400' : 'text-blue-400'}`}>
                                {isAnanasi2026(character) && g === 'tribe_gift' ? 'Aspect Gifts' : isAnanasi2026(character) && g === 'auspice' ? 'Faction Gifts' : isBastet2026(character) && g === 'auspice' ? 'Pryio Gifts' : GROUP_LABELS[g] || g}
                              </h4>
                              <div className="space-y-3">
                                {groupedFactionTrees[g].map(t => renderTree(t.tree_id, false))}
                              </div>
                            </div>
                          ))
                        }
                      </div>
                    )}
                    {innateTreeIds.length === 0 && Object.keys(groupedFactionTrees).length === 0 && (
                      <p className="text-gray-400 text-sm text-center py-8">No power trees available.</p>
                    )}
                  </div>
                );
              })()}

              {/* ── Merits tab ── */}
              {freebieWizardTab === 'merits' && (() => {
                const merits = getAvailableMerits(character, true);
                return merits.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center py-8">No merits available for your faction.</p>
                ) : (
                  <div className="space-y-2">
                    {merits.map(merit => {
                      const hasMerit = (character.merits || {})[merit.merit_id];
                      const isRequiredMerit = merit.merit_id === 'kinfolk' && character.subfaction === 'kinfolk';
                      const cost = calculateXPCost(character, 'merit', merit.merit_id);
                      const prereq = getMeritPrereqStatus(character, merit.merit_id);
                      const canAfford = character.totalXP >= cost && prereq.met;
                      return (
                        <div
                          key={merit.merit_id}
                          className={`${themeClasses.card} p-3 flex items-start justify-between gap-3 ${
                            hasMerit ? 'border border-green-500 border-opacity-70' : ''
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="font-medium flex items-center gap-2">
                              {merit.merit_name}
                              {merit.can_purchase_multiple === 'true' && hasMerit && (
                                <span className="text-xs text-blue-400">(×{hasMerit})</span>
                              )}
                            </div>
                            <div className="text-xs text-gray-400 mt-1">{isBastet2026(character) && merit.merit_id === 'umbral_affinity' ? 'Gain Step Sideways and reduce its meditation time to 30 seconds.' : merit.description}</div>
                            {merit.special_notes && (
                              <div className="text-xs text-yellow-400 italic mt-1">{merit.special_notes}</div>
                            )}
                            {!prereq.met && prereq.label && (
                              <div className="text-xs text-red-400 mt-1">⛔ {prereq.label}</div>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className={`text-sm font-bold ${
                              cost === 0 ? 'text-green-400' : canAfford || hasMerit ? 'text-blue-300' : 'text-gray-500'
                            }`}>
                              {cost === 0 ? 'FREE' : `${cost} XP`}
                            </span>
                            {hasMerit && merit.can_purchase_multiple !== 'true' ? (
                              <div className="flex items-center gap-2">
                                <span className="text-green-400 text-xs">✓ Owned</span>
                                {!isRequiredMerit && <button
                                  onClick={async () => {
                                    const updated = reduceCharacter(character, { type: 'merit', itemId: merit.merit_id });
                                    await updateCurrentCharacter(updated);
                                  }}
                                  className="text-xs text-red-400 hover:text-red-300"
                                >
                                  Remove
                                </button>}
                              </div>
                            ) : (
                              <button
                                onClick={async () => {
                                  if (!canAfford) return;
                                  const updated = advanceCharacter(character, {
                                    type: 'merit',
                                    itemId: merit.merit_id,
                                    level: (hasMerit || 0) + 1,
                                    cost,
                                  });
                                  await updateCurrentCharacter(updated);
                                }}
                                disabled={!canAfford}
                                className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded font-medium"
                              >
                                Buy
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* ── Lores tab ── */}
              {freebieWizardTab === 'lores' && (() => {
                const lores = getAvailableLores(character, true);
                return lores.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center py-8">No lores available for your faction.</p>
                ) : (
                  <div className="space-y-2">
                    {lores.map(lore => {
                      const owned = (character.lores || []).some(l =>
                        (typeof l === 'string' ? l : l.lore_id) === lore.lore_id
                      );
                      const cost = calculateXPCost(character, 'lore', lore.lore_id);
                      const canAfford = character.totalXP >= cost && !owned;
                      return (
                        <div
                          key={lore.lore_id}
                          className={`${themeClasses.card} p-3 flex items-start justify-between gap-3 ${
                            owned ? 'border border-green-500 border-opacity-70' : ''
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="font-medium">{lore.lore_name}</div>
                            <div className="text-xs text-gray-400 mt-1">{lore.description}</div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className={`text-sm font-bold ${canAfford || owned ? 'text-blue-300' : 'text-gray-500'}`}>
                              {cost} XP
                            </span>
                            {owned ? (
                              <span className="text-green-400 text-xs">✓ Owned</span>
                            ) : (
                              <button
                                onClick={async () => {
                                  if (!canAfford) return;
                                  const updated = advanceCharacter(character, {
                                    type: 'lore',
                                    itemId: lore.lore_id,
                                    level: 1,
                                    cost,
                                  });
                                  await updateCurrentCharacter(updated);
                                }}
                                disabled={!canAfford}
                                className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded font-medium"
                              >
                                Buy
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* ── Stats tab ── */}
              {freebieWizardTab === 'stats' && (() => {
                const energyCap = getEnergyCapForCharacter(character);
                const energyCost = calculateXPCost(character, 'energy');
                const willpowerCost = calculateXPCost(character, 'willpower');
                const virtueCost = calculateXPCost(character, 'virtue');
                const isAngst = character.stats.virtueType === 'Angst';

                const StatRow = ({ label, sublabel, current, max, cost, canBuy, canRemove, onBuy, onRemove, buyLabel = 'Buy Level', removeLabel = 'Remove Level' }) => (
                  <div className={`${themeClasses.card} p-3`}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-bold text-lg">{label}</h4>
                        {sublabel && <p className="text-sm text-gray-300 mb-2">{sublabel}</p>}
                        <div className="flex items-center mb-2">
                          <span className="text-sm text-gray-400 mr-2">Current:</span>
                          <span className="text-lg font-bold text-blue-400">{current}</span>
                          {max != null && <span className="text-sm text-gray-400 ml-1">/ {max}</span>}
                        </div>
                      </div>
                      <div className="flex gap-2 items-start">
                        {canRemove && (
                          <button
                            onClick={onRemove}
                            className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                          >
                            {removeLabel}
                          </button>
                        )}
                        <button
                          onClick={onBuy}
                          disabled={!canBuy}
                          className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                            canBuy
                              ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                              : 'bg-gray-700 cursor-not-allowed text-gray-400'
                          }`}
                        >
                          {canBuy ? `${buyLabel} (${cost} XP)` : 'Cannot Afford'}
                        </button>
                      </div>
                    </div>
                  </div>
                );

                return (
                  <div className="space-y-3">
                    <StatRow
                      label={character.stats.energyType}
                      sublabel="Your character's supernatural energy pool"
                      current={character.stats.energy}
                      max={energyCap}
                      cost={energyCost}
                      canBuy={character.totalXP >= energyCost && character.stats.maxEnergy < energyCap}
                      canRemove={character.stats.energy > 1}
                      onBuy={async () => {
                        const updated = advanceCharacter(character, { type: 'energy', itemId: 'energy', cost: energyCost });
                        await updateCurrentCharacter(updated);
                      }}
                      onRemove={async () => {
                        const updated = reduceCharacter(character, { type: 'energy', itemId: 'energy' });
                        await updateCurrentCharacter(updated);
                      }}
                    />
                    <StatRow
                      label="Willpower"
                      sublabel="Your character's mental resilience and determination"
                      current={character.stats.willpower}
                      cost={willpowerCost}
                      canBuy={character.totalXP >= willpowerCost}
                      canRemove={character.stats.willpower > 1}
                      onBuy={async () => {
                        const updated = advanceCharacter(character, { type: 'willpower', itemId: 'willpower', cost: willpowerCost });
                        await updateCurrentCharacter(updated);
                      }}
                      onRemove={async () => {
                        const updated = reduceCharacter(character, { type: 'willpower', itemId: 'willpower' });
                        await updateCurrentCharacter(updated);
                      }}
                    />
                    {!isAnanasi2026(character) && <StatRow
                      label={character.stats.virtueType}
                      sublabel={isAngst
                        ? 'Your character\'s inner turmoil and suffering. Lower is better for Wraiths.'
                        : 'Your character\'s moral compass and spiritual strength'}
                      current={character.stats.virtue}
                      max={10}
                      cost={virtueCost}
                      canBuy={!isAngst && character.totalXP >= virtueCost && character.stats.virtue < 10}
                      canRemove={!isAngst && character.stats.virtue > 0}
                      buyLabel="Next Level"
                      onBuy={async () => {
                        const updated = advanceCharacter(character, { type: 'virtue', itemId: 'virtue', cost: virtueCost });
                        await updateCurrentCharacter(updated);
                      }}
                      onRemove={async () => {
                        const updated = reduceCharacter(character, { type: 'virtue', itemId: 'virtue' });
                        await updateCurrentCharacter(updated);
                      }}
                    />}
                    {isAngst && (
                      <div className="flex gap-2 justify-end">
                        {character.stats.virtue > 0 && (
                          <button
                            onClick={async () => {
                              if (character.totalXP < 2) return;
                              const updated = reduceCharacter(character, { type: 'virtue', itemId: 'virtue' });
                              updated.totalXP -= 2;
                              updated.xpSpent += 2;
                              updated.xpHistory = [
                                ...(updated.xpHistory || []),
                                {
                                  timestamp: new Date().toISOString(),
                                  type: 'loss',
                                  amount: 2,
                                  reason: 'Reduced Angst',
                                  previousTotal: character.totalXP,
                                  newTotal: character.totalXP - 2,
                                },
                              ];
                              await updateCurrentCharacter(updated);
                            }}
                            disabled={character.totalXP < 2}
                            className={`px-3 py-2 rounded font-medium text-sm ${
                              character.totalXP >= 2 ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-gray-700 cursor-not-allowed text-gray-400'
                            }`}
                          >
                            Reduce Angst (-2 XP)
                          </button>
                        )}
                        {character.stats.virtue < 10 && (
                          <button
                            onClick={async () => {
                              const updated = advanceCharacter(character, { type: 'virtue', itemId: 'virtue', cost: 0 });
                              await updateCurrentCharacter(updated);
                            }}
                            className="px-4 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-500 text-white"
                          >
                            Increase Angst (free)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ── Coin tab ── */}
              {freebieWizardTab === 'coin' && (
                <div className="space-y-4">
                  <div className={`${themeClasses.card} p-4`}>
                    <p className="text-sm text-gray-400 mb-4">
                      All characters start with <span className="text-yellow-300 font-semibold">5 {character.faction === 'wraith' ? 'Oboli' : 'Silvers'}</span> already in your purse.
                      You may spend freebie XP here to start with additional coin.
                    </p>
                    <div className="flex flex-wrap gap-4">
                      {[
                        {
                          label: `1 ${character.faction === 'wraith' ? 'Obulus' : 'Silver'}`,
                          sub: `= 12 ${character.faction === 'wraith' ? 'Bits' : 'Copper'}`,
                          cost: 3,
                          coinKey: 'silvers',
                          amount: 1,
                        },
                        {
                          label: `4 ${character.faction === 'wraith' ? 'Bits' : 'Copper'}`,
                          sub: '',
                          cost: 1,
                          coinKey: 'coppers',
                          amount: 4,
                        },
                      ].map(({ label, sub, cost, coinKey, amount }) => (
                        <div key={coinKey} className="flex items-center gap-3 bg-gray-700 bg-opacity-50 rounded-lg p-3">
                          <div>
                            <div className="font-medium text-sm">{label}</div>
                            {sub && <div className="text-xs text-gray-400">{sub}</div>}
                          </div>
                          <span className="text-blue-300 font-bold text-sm">{cost} XP</span>
                          <button
                            onClick={async () => {
                              if (character.totalXP < cost) return;
                              const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                              const now = new Date().toISOString();
                              await updateCurrentCharacter({
                                ...character,
                                totalXP: character.totalXP - cost,
                                xpSpent: character.xpSpent + cost,
                                inventory: {
                                  ...inv,
                                  coin: {
                                    ...inv.coin,
                                    [coinKey]: (inv.coin?.[coinKey] || 0) + amount,
                                  },
                                },
                                xpHistory: [
                                  ...(character.xpHistory || []),
                                  {
                                    timestamp: now,
                                    type: 'loss',
                                    amount: cost,
                                    reason: `Freebie: purchased ${label} (starting coin)`,
                                    previousTotal: character.totalXP,
                                    newTotal: character.totalXP - cost,
                                  },
                                ],
                                lastModified: now,
                              });
                            }}
                            disabled={character.totalXP < cost}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded text-sm font-medium"
                          >
                            Buy
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-4 text-center">
                      <div>
                        <div className="text-xs text-gray-400 mb-1">
                          {character.faction === 'wraith' ? 'Oboli' : 'Silvers'} Purchased
                        </div>
                        <div className="text-2xl font-bold">{character.inventory?.coin?.silvers || 0}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-1">
                          {character.faction === 'wraith' ? 'Bits' : 'Copper'} Purchased
                        </div>
                        <div className="text-2xl font-bold">{character.inventory?.coin?.coppers || 0}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Items tab ── */}
              {freebieWizardTab === 'items' && (() => {
                const isWraith = character.faction === 'wraith';
                const S = isWraith ? 'Obulus' : 'Silver';
                const C = isWraith ? 'Bit' : 'Copper';
                const coinBalance = (character.inventory?.coin?.silvers || 0) * 12 + (character.inventory?.coin?.coppers || 0);
                const copperToStr = (c) => {
                  if (c === 0) return 'Free';
                  const s = Math.floor(c / 12);
                  const cu = c % 12;
                  if (s === 0) return `${cu} ${C}`;
                  if (cu === 0) return `${s} ${S}`;
                  return `${s} ${S} ${cu} ${C}`;
                };
                const buyItem = async (name, copperCost) => {
                  if (coinBalance < copperCost) { alert(`Not enough coin (need ${copperToStr(copperCost)})`); return; }
                  const remaining = coinBalance - copperCost;
                  const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                  await updateCurrentCharacter({
                    ...character,
                    inventory: {
                      ...inv,
                      coin: { silvers: Math.floor(remaining / 12), coppers: remaining % 12 },
                      items: [...(inv.items || []), name],
                    },
                    lastModified: new Date().toISOString(),
                  });
                };
                const removeItem = async (name, copperCost) => {
                  const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                  const idx = (inv.items || []).findIndex(i => i === name);
                  if (idx === -1) return;
                  const refunded = coinBalance + copperCost;
                  const newItems = [...(inv.items || [])];
                  newItems.splice(idx, 1);
                  await updateCurrentCharacter({
                    ...character,
                    inventory: {
                      ...inv,
                      coin: { silvers: Math.floor(refunded / 12), coppers: refunded % 12 },
                      items: newItems,
                    },
                    lastModified: new Date().toISOString(),
                  });
                };
                const MUNDANE = [
                  ['Light Armor', 8], ['Medium Armor', 12], ['Heavy Armor', 21],
                  ['Ranged Weapon', 12], ['Martial Weapon', 12], ['Shield', 18],
                  ['Silver Dagger', 180], ['Key', 2], ['Lock', 12],
                ];
                const SUPERNATURAL = [
                  ['Antidote', 4], ['Healing Potion', 5], ['Simple Ritual', 12],
                  ['Complex Ritual', 36], ['Expert Ritual', 120], ['Relic (Generic)', 72],
                  ['Melee \u2013 Iron', 60], ['Melee \u2013 Silver', 180], ['Melee \u2013 Gold', 360],
                  ...(isWraith ? [['Bit', 6], ['Obulus', 24]] : []),
                ];
                const ownedItems = character.inventory?.items || [];
                return (
                  <div className="space-y-4">
                    {/* Balance */}
                    <div className={`${themeClasses.card} p-3 flex items-center justify-between`}>
                      <span className="text-sm text-gray-400">Current coin balance</span>
                      <span className="font-bold text-lg text-yellow-300">
                        {Math.floor(coinBalance / 12)} {S}, {coinBalance % 12} {C}
                      </span>
                    </div>

                    {/* Owned items */}
                    {ownedItems.length > 0 && (
                      <div className={`${themeClasses.card} p-3`}>
                        <h4 className="font-semibold mb-2 text-green-400">Items Purchased</h4>
                        <div className="space-y-1">
                          {ownedItems.map((item, idx) => {
                            const catalogCost = [...MUNDANE, ...SUPERNATURAL].find(([n]) => n === item)?.[1];
                            return (
                              <div key={idx} className="flex items-center justify-between py-1 border-b border-gray-700 last:border-0">
                                <span className="text-sm">{item}</span>
                                <div className="flex items-center gap-2">
                                  {catalogCost != null && (
                                    <span className="text-xs text-gray-400">{copperToStr(catalogCost)}</span>
                                  )}
                                  <button
                                    onClick={() => catalogCost != null ? removeItem(item, catalogCost) : (async () => {
                                      const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                                      const newItems = [...(inv.items || [])];
                                      newItems.splice(idx, 1);
                                      await updateCurrentCharacter({ ...character, inventory: { ...inv, items: newItems }, lastModified: new Date().toISOString() });
                                    })()}
                                    className="text-xs text-red-400 hover:text-red-300"
                                  >
                                    {catalogCost != null ? 'Refund' : '✕'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Mundane catalog */}
                    <div className={`${themeClasses.card} p-3`}>
                      <h4 className="font-semibold mb-3 text-gray-300">Mundane Items</h4>
                      <div className="space-y-2">
                        {MUNDANE.map(([name, copper]) => {
                          const owned = ownedItems.filter(i => i === name).length;
                          const canAfford = coinBalance >= copper;
                          return (
                            <div key={name} className="flex items-center justify-between">
                              <div>
                                <span className="text-sm">{name}</span>
                                {owned > 0 && <span className="ml-2 text-xs text-green-400">(×{owned})</span>}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className={`text-xs font-medium ${canAfford ? 'text-yellow-300' : 'text-gray-500'}`}>{copperToStr(copper)}</span>
                                <button
                                  onClick={() => buyItem(name, copper)}
                                  disabled={!canAfford}
                                  className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded font-medium"
                                >Buy</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Supernatural catalog */}
                    <div className={`${themeClasses.card} p-3`}>
                      <h4 className="font-semibold mb-3 text-gray-300">Supernatural Items</h4>
                      <div className="space-y-2">
                        {SUPERNATURAL.map(([name, copper]) => {
                          const owned = ownedItems.filter(i => i === name).length;
                          const canAfford = coinBalance >= copper;
                          return (
                            <div key={name} className="flex items-center justify-between">
                              <div>
                                <span className="text-sm">{name}</span>
                                {owned > 0 && <span className="ml-2 text-xs text-green-400">(×{owned})</span>}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className={`text-xs font-medium ${canAfford ? 'text-yellow-300' : 'text-gray-500'}`}>{copperToStr(copper)}</span>
                                <button
                                  onClick={() => buyItem(name, copper)}
                                  disabled={!canAfford}
                                  className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded font-medium"
                                >Buy</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {(character.garouStartingRankPending || character.ananasiStartingRankPending || character.bastetStartingRankPending || character.grondrStartingRankPending) && (() => {
                const isAnanasiRank = character.ananasiStartingRankPending && isAnanasi2026(character);
                const isBastetRank = character.bastetStartingRankPending && isBastet2026(character);
                const isGrondrRank = character.grondrStartingRankPending && isGrondr2026(character);
                const ranks = isAnanasiRank ? ANANASI_STARTING_RANKS : isBastetRank ? BASTET_STARTING_RANKS : isGrondrRank ? GRONDR_STARTING_RANKS : GAROU_STARTING_RANKS;
                const rankStatus = isAnanasiRank ? getAnanasiStartingRankStatus(character) : isBastetRank ? getBastetStartingRankStatus(character, gameData.powerTrees) : isGrondrRank ? getGrondrStartingRankStatus(character, gameData.powerTrees) : getGarouStartingRankStatus(character, gameData.powerTrees);
                return (
                  <div className={`${themeClasses.card} p-3`}>
                    <label className="block text-sm font-medium mb-2" htmlFor="starting-rank">Starting Rank</label>
                    <select
                      id="starting-rank"
                      value={character.rank || ''}
                      onChange={async event => {
                        await updateCurrentCharacter({ ...character, rank: event.target.value });
                      }}
                      className="bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white"
                    >
                      {!ranks.includes(character.rank) && <option value="">Select rank</option>}
                      {ranks.map(rank => <option key={rank} value={rank}>{isAnanasiRank || isGrondrRank ? `Rank ${rank}` : formatDisplayText(rank)}</option>)}
                    </select>
                    <p className={`text-sm mt-2 ${rankStatus.valid ? 'text-green-400' : 'text-yellow-400'}`}>
                      {rankStatus.required < 0
                        ? 'Select an eligible starting rank.'
                        : `Level 3 gifts: ${rankStatus.levelThreeGifts} / ${rankStatus.required} required`}
                    </p>
                  </div>
                );
              })()}

              {/* Finalize button */}
              <div className="flex justify-end pt-2 border-t border-gray-700">
                <button
                  onClick={async () => {
                    if (character.garouStartingRankPending &&
                        (!gameData.powerTrees.length || !getGarouStartingRankStatus(character, gameData.powerTrees).valid)) return;
                    if (character.ananasiStartingRankPending &&
                      (!isAnanasi2026(character) || !getAnanasiStartingRankStatus(character).valid)) return;
                    if (character.bastetStartingRankPending &&
                      (!isBastet2026(character) || !getBastetStartingRankStatus(character, gameData.powerTrees).valid)) return;
                    if (character.grondrStartingRankPending &&
                      (!isGrondr2026(character) || !getGrondrStartingRankStatus(character, gameData.powerTrees).valid)) return;
                    if (character.totalXP > 0) {
                      const confirmed = window.confirm(
                        `You have ${character.totalXP} XP unspent. This XP will be permanently lost. Continue?`
                      );
                      if (!confirmed) return;
                    }
                    const now = new Date().toISOString();
                    await updateCurrentCharacter({
                      ...character,
                      freebieWizardComplete: true,
                      garouStartingRankPending: false,
                      ananasiStartingRankPending: false,
                      bastetStartingRankPending: false,
                      grondrStartingRankPending: false,
                      totalXP: 0,
                      lastModified: now,
                    });
                  }}
                  disabled={(character.garouStartingRankPending && (!gameData.powerTrees.length || !getGarouStartingRankStatus(character, gameData.powerTrees).valid)) ||
                    (character.ananasiStartingRankPending && (!isAnanasi2026(character) || !getAnanasiStartingRankStatus(character).valid)) ||
                    (character.bastetStartingRankPending && (!isBastet2026(character) || !getBastetStartingRankStatus(character, gameData.powerTrees).valid)) ||
                    (character.grondrStartingRankPending && (!isGrondr2026(character) || !getGrondrStartingRankStatus(character, gameData.powerTrees).valid))}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 active:bg-green-800 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg font-bold text-base shadow"
                >
                  {character.totalXP === 0
                    ? '✅ Finalize Character'
                    : `⚠️ Finalize (${character.totalXP} XP will be lost)`}
                </button>
              </div>
            </div>
          ) : (<>

          {/* Tabs - Scrollable on mobile */}
          <div className="overflow-x-auto mb-5 border-b border-gray-700">
            <div className="flex space-x-1 min-w-max">
              {['overview', 'advancement', 'powers', 'power-index', 'lore', 'history', 'xp-tracking', 'notes', 'st-tools', 'inventory', 'faction-change', 'self-nerf', 'rank-gen'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 text-sm sm:text-base font-medium capitalize transition-colors whitespace-nowrap ${
                    activeTab === tab
                      ? 'text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {tab === 'xp-tracking' ? 'XP Tracking' : 
                   tab === 'faction-change' ? 'Faction Change' : 
                   tab === 'self-nerf' ? 'Self Nerf' :
                   tab === 'rank-gen' ? 'Rank/Gen' :
                   tab === 'power-index' ? 'Power Index' :
                   tab === 'st-tools' ? (
                     <span className="flex items-center gap-1">
                       {stModeUnlocked ? '🔓' : '🔒'} ST Tools
                     </span>
                   ) : tab}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Character Information Editor — key forces re-init when switching characters */}
              <div key={character.id || character._id} className={`${themeClasses.card} p-5 md:col-span-2 lg:col-span-3`}>
                <h3 className="text-xl font-bold mb-2">Character Information</h3>
                <div className="grid md:grid-cols-2 gap-2">
                  <div>
                    <label className={themeClasses.label}>Character Name</label>
                    <input
                      type="text"
                      defaultValue={character.name || ''}
                      onBlur={async (e) => {
                        if (e.target.value !== (character.name || '')) {
                          await updateCurrentCharacter({ ...character, name: e.target.value, lastModified: new Date().toISOString() });
                        }
                      }}
                      className={themeClasses.input}
                      placeholder="Enter character name..."
                    />
                  </div>
                  <div>
                    <label className={themeClasses.label}>Player Name</label>
                    <input
                      type="text"
                      defaultValue={character.player || ''}
                      onBlur={async (e) => {
                        if (e.target.value !== (character.player || '')) {
                          await updateCurrentCharacter({ ...character, player: e.target.value, lastModified: new Date().toISOString() });
                        }
                      }}
                      className={themeClasses.input}
                      placeholder="Enter player name..."
                    />
                  </div>

                  {character.faction === 'vampire' && (
                    <div className="md:col-span-2">
                      <label className={themeClasses.label}>Sire</label>
                      <input
                        type="text"
                        defaultValue={character.sire || ''}
                        onBlur={async (e) => {
                          if (e.target.value !== (character.sire || '')) {
                            await updateCurrentCharacter({ ...character, sire: e.target.value, lastModified: new Date().toISOString() });
                          }
                        }}
                        className={themeClasses.input}
                        placeholder="Enter your sire's name..."
                      />
                    </div>
                  )}

                  {character.faction === 'shifter' && (
                    <div className="md:col-span-2">
                      <label className={themeClasses.label}>Deed Name</label>
                      <input
                        type="text"
                        defaultValue={character.deedname || ''}
                        onBlur={async (e) => {
                          if (e.target.value !== (character.deedname || '')) {
                            await updateCurrentCharacter({ ...character, deedname: e.target.value, lastModified: new Date().toISOString() });
                          }
                        }}
                        className={themeClasses.input}
                        placeholder="Enter your deed name..."
                      />
                    </div>
                  )}

                  {isAnanasi2026(character) && (
                    <div className="md:col-span-2 space-y-2">
                      <div>Breed: {gameData.powerTrees.find(tree => tree.tree_id === character.breed)?.tree_name}</div>
                      <div>Faction: {gameData.powerTrees.find(tree => tree.tree_id === character.auspice)?.tree_name}</div>
                      <div>Aspect: {gameData.powerTrees.find(tree => tree.tree_id === character.ananasiAspect)?.tree_name}</div>
                      <div>Purpose: {ANANASI_2026.purposes[character.ananasiAspect]?.[character.auspice]}</div>
                      <label className={themeClasses.label} htmlFor="ananasi-character-patron">Patron</label>
                      <input id="ananasi-character-patron" defaultValue={character.patron || ''} className={themeClasses.input}
                        onBlur={async event => {
                          if (event.target.value !== (character.patron || '')) {
                            await updateCurrentCharacter({ ...character, patron: event.target.value });
                          }
                        }} />
                    </div>
                  )}

                  {isBastet2026(character) && (
                    <div className="md:col-span-2">
                      <div className="mb-2">Breed: {gameData.powerTrees.find(tree => tree.tree_id === character.breed)?.tree_name}</div>
                      <label className={themeClasses.label} htmlFor="bastet-character-pryio">Pryio</label>
                      <select id="bastet-character-pryio" value={character.auspice || ''} className={themeClasses.input}
                        onChange={async event => {
                          await updateCurrentCharacter(changeBastetPryio(character, event.target.value));
                        }}>
                        {BASTET_2026.roles.map(id => <option key={id} value={id}>{gameData.powerTrees.find(tree => tree.tree_id === id)?.tree_name}</option>)}
                      </select>
                    </div>
                  )}

                  {character.faction === 'wraith' && character.shadowArchetype && (
                    <div className="md:col-span-2">
                      <label className={themeClasses.label}>Shadow</label>
                      <div className={themeClasses.input + ' flex items-center text-red-300'}>
                        {gameData.shadowArchetypes?.find(a => a.archetype_id === character.shadowArchetype)?.archetype_name || character.shadowArchetype}
                      </div>
                    </div>
                  )}
                </div>
                {(!character.name || !character.player) && (
                  <div className="mt-3 p-3 bg-yellow-600 bg-opacity-20 rounded-lg">
                    <div className="text-yellow-300 text-sm">
                      💡 <strong>Missing Information:</strong> {!character.name && 'Character name'}{!character.name && !character.player && ' and '}{!character.player && 'Player name'} {(!character.name || !character.player) ? 'should be filled in' : ''} for a complete character sheet.
                    </div>
                  </div>
                )}
              </div>

              {/* Character Traits */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-3">Character Traits</h3>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const trait = getCharacterTrait(character);
                    const isUnliving = trait === 'Unliving';
                    return (
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${
                        isUnliving
                          ? 'bg-purple-900 bg-opacity-40 border-purple-500 text-purple-300'
                          : 'bg-green-900 bg-opacity-40 border-green-500 text-green-300'
                      }`}>
                        {trait}
                      </span>
                    );
                  })()}
                </div>
                {getCharacterTrait(character) === 'Unliving' && (
                  <p className="text-xs text-gray-400 mt-2">Cannot be healed by Medicine.</p>
                )}
                {(() => {
                  const scorches = getScorchedBy(character);
                  if (!scorches.length) return null;
                  return (
                    <div className="mt-2">
                      <p className="text-xs text-gray-400">
                        <span className="font-semibold text-orange-400">Scorched by:</span> {scorches.join(', ')}
                      </p>
                    </div>
                  );
                })()}
                {isBastet2026(character) && (
                  <div className="mt-2 text-sm">
                    {BASTET_2026.tribes[character.subfaction]?.advantage && <p>{BASTET_2026.tribes[character.subfaction].advantage}</p>}
                    {getBastetYava(character).map((yava, index) => (
                      <p key={index}>Yava {index + 1}: {yava.active ? yava.description : 'Averted'}</p>
                    ))}
                  </div>
                )}
                {isGrondr2026(character) && (
                  <p className="mt-2 text-sm text-green-400">
                    Bane Charm (Innate Bane): {gameData.powerTrees.find(tree => tree.tree_id === character.grondrBaneTree)?.tree_name || 'None'} (not corrupt). May be used tainted or untainted.
                  </p>
                )}
                {character.faction === 'vampire' && (() => {
                  const curse = getClanCurse(character.subfaction);
                  if (!curse) return null;
                  return (
                    <div className="mt-2">
                      <p className="text-xs text-gray-400">
                        <span className="font-semibold text-red-400">Clan Curse:</span> {curse}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* Statistics */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Statistics</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Health</span>
                    <span className="font-medium">{character.stats.health} / {getEffectiveMaxHealth(character)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Willpower</span>
                    <span className="font-medium">{character.stats.willpower}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>{character.stats.energyType}</span>
                    <span className="font-medium">{character.stats.energy} / {character.stats.maxEnergy}</span>
                  </div>
                  {!isAnanasi2026(character) && <div className="flex justify-between items-center">
                    <span>{character.stats.virtueType}</span>
                    <span className="font-medium">{character.stats.virtue}</span>
                  </div>}
                </div>
              </div>

              {/* Experience */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Experience</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Total XP</span>
                    <span className="font-medium text-green-400">{character.totalXP}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>XP Spent</span>
                    <span className="font-medium">{character.xpSpent}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Check-ins</span>
                    <span className="font-medium">{character.checkInCount}</span>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Skills</h3>
                <div className="space-y-2">
                  {Object.entries(character.skills || {}).map(([skillId, level]) => {
                    const skill = gameData.skills?.find(s => s.skill_id === skillId);
                    return (
                      <div key={skillId} className="flex justify-between items-center">
                        <span className="capitalize">{skill?.skill_name || skillId}:</span>
                        <div className="flex">
                          {[1, 2, 3].map(dot => (
                            <div
                              key={dot}
                              className={`w-3 h-3 rounded-full ml-1 ${
                                dot <= level ? 'bg-blue-500' : 'bg-gray-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {Object.keys(character.skills || {}).length === 0 && (
                    <p className="text-gray-400 text-sm">No skills learned</p>
                  )}
                </div>
              </div>

              {/* Merits */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Merits</h3>
                <div className="space-y-2">
                  {Object.entries(character.merits || {}).map(([meritId, value]) => {
                    const merit = gameData.merits.find(m => m.merit_id === meritId);
                    const isStackable = merit?.can_purchase_multiple === 'true';
                    const displayText = isStackable && value > 1 ? `${merit?.merit_name || meritId} (x${value})` : (merit?.merit_name || meritId);
                    return (
                      <div key={meritId} className="p-2 bg-blue-600 bg-opacity-20 rounded">
                        <div className="font-medium">{displayText}</div>
                        <div className="text-xs text-gray-400">{merit?.description}</div>
                      </div>
                    );
                  })}
                  {Object.keys(character.merits || {}).length === 0 && (
                    <p className="text-gray-400 text-sm">No merits</p>
                  )}
                </div>
              </div>

              {/* Fundamental Powers */}
              {character.fundamentalPowers.length > 0 && (
                <div className={`${themeClasses.card} p-3`}>
                  <h3 className="text-xl font-bold mb-2">Fundamental Powers</h3>
                  <div className="flex flex-wrap gap-2">
                    {character.fundamentalPowers.map(power => (
                      <span key={power} className="px-3 py-1 bg-purple-600 rounded text-sm">
                        {power}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Derangements, Flaws, Mutations, & Permataint */}
              {character.selfNerfs && character.selfNerfs.length > 0 && (
                <div className={`${themeClasses.card} p-3`}>
                  <h3 className="text-xl font-bold mb-2">Derangements, Flaws, Mutations, & Permataint</h3>
                  <div className="space-y-2">
                    {character.selfNerfs.map((selfNerf, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-red-900 bg-opacity-20 rounded border border-red-500">
                        <div className="flex items-center">
                          <span className={`px-2 py-1 text-xs rounded-full mr-3 ${
                            selfNerf.type === 'derangement' ? 'bg-blue-600 text-blue-100' :
                            selfNerf.type === 'flaw' ? 'bg-red-600 text-red-100' :
                            selfNerf.type === 'mutation' ? 'bg-yellow-600 text-yellow-100' :
                            'bg-purple-600 text-purple-100'
                          }`}>
                            {selfNerf.type}
                          </span>
                          <div>
                            <div className="font-medium text-red-300">{selfNerf.name}</div>
                            <div className="text-xs text-gray-400">{selfNerf.category}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'advancement' && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Enhanced XP Display */}
              <div className={`${themeClasses.card} p-3 md:col-span-2 lg:col-span-3`}>
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-lg">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-2 space-y-2 sm:space-y-0">
                    <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-white">Experience Points</h3>
                    <div className="text-center sm:text-right">
                      <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">{character.totalXP}</div>
                      <div className="text-blue-200 text-sm">Available XP</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-center">
                    <div className="bg-white bg-opacity-20 rounded-lg p-3">
                      <div className="text-2xl font-bold text-white">{character.totalXP + character.xpSpent}</div>
                      <div className="text-blue-200 text-sm">Total Earned</div>
                    </div>
                    <div className="bg-white bg-opacity-20 rounded-lg p-3">
                      <div className="text-2xl font-bold text-red-200">{character.xpSpent}</div>
                      <div className="text-blue-200 text-sm">XP Spent</div>
                    </div>
                    <div className="bg-white bg-opacity-20 rounded-lg p-3">
                      <div className="text-2xl font-bold text-yellow-200">{character.checkInCount || 0}</div>
                      <div className="text-blue-200 text-sm">Check-ins</div>
                    </div>
                    <div className="bg-white bg-opacity-20 rounded-lg p-3">
                      <div className="text-2xl font-bold text-green-200">{(character.checkInCount || 0) * 3}</div>
                      <div className="text-blue-200 text-sm">From Check-ins</div>
                    </div>
                  </div>
                  {character.totalXP < 10 && character.totalXP > 0 && (
                    <div className="mt-3 p-3 bg-yellow-600 bg-opacity-30 rounded-lg">
                      <div className="text-yellow-200 text-sm">
                        💡 <strong>Tip:</strong> You have limited XP. Consider your advancement priorities carefully!
                      </div>
                    </div>
                  )}
                  {character.totalXP === 0 && (
                    <div className="mt-3 p-3 bg-red-600 bg-opacity-30 rounded-lg">
                      <div className="text-red-200 text-sm">
                        ⚠️ <strong>No XP Available:</strong> Check in to earn more experience points or use the XP Tracking tab to add XP.
                      </div>
                    </div>
                  )}
                  {character.totalXP >= 50 && (
                    <div className="mt-3 p-3 bg-green-600 bg-opacity-30 rounded-lg">
                      <div className="text-green-200 text-sm">
                        🎉 <strong>XP Rich:</strong> You have plenty of experience to advance your character significantly!
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Skill Advancement - Column 1 */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Advance Skills</h3>
                <div className="space-y-3">
                  {gameData.skills?.map(skill => {
                    if (!skill || !skill.skill_id) return null;
                    const currentLevel = character.skills?.[skill.skill_id] || 0;
                    const canAdvance = currentLevel < 3;
                    const nextLevel = currentLevel + 1;
                    const cost = canAdvance ? calculateXPCost(character, 'skill', skill.skill_id, nextLevel) : 0;
                    const canAfford = character.totalXP >= cost;
                    const canAdvanceNow = canAdvance && canAfford && canAdvanceAtCheckIn(character, 'skill', skill.skill_id);
                    
                    return (
                      <div 
                        key={skill.skill_id} 
                        className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                          currentLevel > 0
                            ? 'border-green-500 bg-green-500 bg-opacity-20 shadow-lg'
                            : canAdvanceNow
                              ? 'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md hover:scale-[1.02]'
                              : canAfford
                                ? 'border-yellow-500 bg-yellow-500 bg-opacity-10 hover:border-yellow-400'
                                : 'border-gray-700 bg-gray-800 bg-opacity-50 opacity-60'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <h4 className="font-bold text-lg capitalize">{skill.skill_name}</h4>
                              {currentLevel > 0 && (
                                <div className="ml-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            {skill.faction_restrictions && (
                              <div className="mb-2">
                                <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-yellow-600 text-yellow-100">
                                  Restricted to: {skill.faction_restrictions}
                                </span>
                              </div>
                            )}
                            
                            <p className="text-sm text-gray-300 mb-2">{skill.description}</p>
                            
                            <div className="flex items-center mb-2">
                              <span className="text-sm text-gray-400 mr-2">Level:</span>
                              <div className="flex">
                                {[1, 2, 3].map(dot => (
                                  <div
                                    key={dot}
                                    className={`w-4 h-4 rounded-full mr-1 ${
                                      dot <= currentLevel ? 'bg-blue-500' : 'bg-gray-600'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="ml-2 text-sm font-medium">{currentLevel}/3</span>
                            </div>
                            
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center">
                                <span className={`text-sm font-medium ${
                                  !canAdvance ? 'text-gray-400' : 
                                  canAfford ? 'text-blue-400' : 'text-red-400'
                                }`}>
                                  {!canAdvance ? 'Max Level' : `Next Level: ${cost === 0 ? 'FREE' : `${cost} XP`}`}
                                </span>
                                {!canAfford && cost > 0 && canAdvance && (
                                  <span className="ml-2 text-xs text-red-400">
                                    (Need {cost - character.totalXP} more XP)
                                  </span>
                                )}
                              </div>
                              
                              <div className="flex gap-2">
                                {currentLevel > 0 && (
                                  <button
                                    onClick={async () => {
                                      const updated = reduceCharacter(character, {
                                        type: 'skill',
                                        itemId: skill.skill_id,
                                        level: currentLevel - 1
                                      });
                                      await updateCurrentCharacter(updated);
                                    }}
                                    className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                                  >
                                    Remove Level (+{calculateReductionRefund(character, 'skill', skill.skill_id, currentLevel)} XP)
                                  </button>
                                )}
                                {canAdvance && (
                                  <button
                                    onClick={async () => {
                                      const updated = advanceCharacter(character, {
                                        type: 'skill',
                                        itemId: skill.skill_id,
                                        level: nextLevel,
                                        cost
                                      });
                                      await updateCurrentCharacter(updated);
                                    }}
                                    className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                      canAdvanceNow
                                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                        : canAfford
                                          ? 'bg-yellow-600 hover:bg-yellow-500 text-white'

                                          ``
                                          : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                    }`}
                                    disabled={!canAdvanceNow}
                                  >
                                    {canAdvanceNow ? 'Advance' : canAfford ? 'Limit Reached' : 'Cannot Afford'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Stat Advancement - Column 2 */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Advance Statistics</h3>
                <div className="space-y-3">
                  {/* Energy */}
                  <div 
                    className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                      'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <h4 className="font-bold text-lg">{character.stats.energyType}</h4>
                        </div>
                        
                        <p className="text-sm text-gray-300 mb-2">Your character's supernatural energy pool</p>
                        
                        <div className="flex items-center mb-2">
                          <span className="text-sm text-gray-400 mr-2">Current:</span>
                          <span className="text-lg font-bold text-blue-400">{character.stats.energy}</span>
                        </div>
                        
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-blue-400">
                              Next Level: 3 XP
                            </span>
                            {character.totalXP < 3 && (
                              <span className="ml-2 text-xs text-red-400">
                                (Need {3 - character.totalXP} more XP)
                              </span>
                            )}
                          </div>
                          
                          <div className="flex gap-2">
                            {character.stats.energy > 1 && (
                              <button
                                onClick={async () => {
                                  const updated = reduceCharacter(character, {
                                    type: 'energy',
                                    itemId: 'energy'
                                  });
                                  await updateCurrentCharacter(updated);
                                }}
                                className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                              >
                                Remove Level (+3 XP)
                              </button>
                            )}
                            <button
                              onClick={async () => {
                                const cost = calculateXPCost(character, 'energy');
                                if (character.totalXP >= cost && canAdvanceAtCheckIn(character, 'energy', 'energy')) {
                                  const updated = advanceCharacter(character, {
                                    type: 'energy',
                                    itemId: 'energy',
                                    cost
                                  });
                                  await updateCurrentCharacter(updated);
                                }
                              }}
                              className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                character.stats.maxEnergy >= getEnergyCapForCharacter(character)
                                  ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                                  : character.totalXP >= 3 && canAdvanceAtCheckIn(character, 'energy', 'energy')
                                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                    : 'bg-gray-700 cursor-not-allowed text-gray-400'
                              }`}
                              disabled={character.totalXP < 3 || !canAdvanceAtCheckIn(character, 'energy', 'energy')}
                            >
                              {character.stats.maxEnergy >= getEnergyCapForCharacter(character) 
                                ? 'Maximum' 
                                : character.totalXP >= 3 && canAdvanceAtCheckIn(character, 'energy', 'energy') 
                                  ? 'Advance' 
                                  : 'Cannot Afford'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Willpower */}
                  <div 
                    className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                      'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <h4 className="font-bold text-lg">Willpower</h4>
                        </div>
                        
                        <p className="text-sm text-gray-300 mb-2">Your character's mental resilience and determination</p>
                        
                        <div className="flex items-center mb-2">
                          <span className="text-sm text-gray-400 mr-2">Current:</span>
                          <span className="text-lg font-bold text-blue-400">{character.stats.willpower}</span>
                        </div>
                        
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-blue-400">
                              Next Level: 6 XP
                            </span>
                            {character.totalXP < 6 && (
                              <span className="ml-2 text-xs text-red-400">
                                (Need {6 - character.totalXP} more XP)
                              </span>
                            )}
                          </div>
                          
                          <div className="flex gap-2">
                            {character.stats.willpower > 1 && (
                              <button
                                onClick={async () => {
                                  const updated = reduceCharacter(character, {
                                    type: 'willpower',
                                    itemId: 'willpower'
                                  });
                                  await updateCurrentCharacter(updated);
                                }}
                                className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                              >
                                Remove Level (+6 XP)
                              </button>
                            )}
                            <button
                              onClick={async () => {
                                const cost = calculateXPCost(character, 'willpower');
                                if (character.totalXP >= cost && canAdvanceAtCheckIn(character, 'willpower', 'willpower')) {
                                  const updated = advanceCharacter(character, {
                                    type: 'willpower',
                                    itemId: 'willpower',
                                    cost
                                  });
                                  await updateCurrentCharacter(updated);
                                }
                              }}
                              className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                character.totalXP >= 6 && canAdvanceAtCheckIn(character, 'willpower', 'willpower')
                                  ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                  : 'bg-gray-700 cursor-not-allowed text-gray-400'
                              }`}
                              disabled={character.totalXP < 6 || !canAdvanceAtCheckIn(character, 'willpower', 'willpower')}
                            >
                              {character.totalXP >= 6 && canAdvanceAtCheckIn(character, 'willpower', 'willpower') ? 'Advance' : 'Cannot Afford'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Virtue */}
                  {!isAnanasi2026(character) && <div
                    className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                      'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <h4 className="font-bold text-lg">{character.stats.virtueType}</h4>
                        </div>
                        
                        <p className="text-sm text-gray-300 mb-2">
                          {character.stats.virtueType === 'Angst' 
                            ? 'Your character\'s inner turmoil and suffering. Lower is better for Wraiths.'
                            : 'Your character\'s moral compass and spiritual strength'}
                        </p>
                        
                        <div className="flex items-center mb-2">
                          <span className="text-sm text-gray-400 mr-2">Current:</span>
                          <span className="text-lg font-bold text-blue-400">{character.stats.virtue}</span>
                          <span className="text-sm text-gray-400 ml-2">/ 10</span>
                        </div>
                        
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center">
                            <span className={`text-sm font-medium ${
                              character.stats.virtueType === 'Angst' 
                                ? (character.stats.virtue <= 1 ? 'text-gray-400' : 'text-green-400')
                                : (character.stats.virtue >= 10 ? 'text-gray-400' : 'text-blue-400')
                            }`}>
                            {character.stats.virtueType === 'Angst' 
                                ? (character.stats.virtue <= 0 ? 'Minimum Level' : 'Reduce Angst: 2 XP')
                                : (character.stats.virtue >= 10 ? 'Maximum Level' : 'Next Level: 2 XP')
                              }
                            </span>
                            {character.stats.virtueType === 'Angst' 
                              ? (character.totalXP < 2 && character.stats.virtue > 0 && (
                                  <span className="ml-2 text-xs text-red-400">
                                    (Need {2 - character.totalXP} more XP)
                                  </span>
                                ))
                              : (character.totalXP < 2 && character.stats.virtue < 10 && (
                                  <span className="ml-2 text-xs text-red-400">
                                    (Need {2 - character.totalXP} more XP)
                                  </span>
                                ))
                            }
                          </div>
                          
                          <div className="flex gap-2">
                            {character.stats.virtueType === 'Angst' ? (
                              // Wraith Angst: First button reduces Angst (costs XP - good thing)
                              <>
                                {character.stats.virtue > 0 && (
                                  <button
                                    onClick={async () => {
                                      const cost = 2; // Cost XP to reduce Angst
                                      if (character.totalXP >= cost) {
                                        const updated = reduceCharacter(character, {
                                          type: 'virtue',
                                          itemId: 'virtue'
                                        });
                                        // Manually subtract XP for reducing Angst
                                        updated.totalXP -= cost;
                                        updated.xpSpent += cost;
                                        updated.xpHistory = [
                                          ...(updated.xpHistory || []),
                                          {
                                            timestamp: new Date().toISOString(),
                                            type: 'loss',
                                            amount: cost,
                                            reason: 'Reduced Angst',
                                            previousTotal: character.totalXP,
                                            newTotal: character.totalXP - cost
                                          }
                                        ];
                                        await updateCurrentCharacter(updated);
                                      }
                                    }}
                                    className={`px-3 py-2 rounded font-medium text-sm ${
                                      character.totalXP >= 2 
                                        ? 'bg-green-600 hover:bg-green-700 text-white'
                                        : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                    }`}
                                    disabled={character.totalXP < 2}
                                  >
                                    Reduce Angst (-2 XP)
                                  </button>
                                )}
                                {character.stats.virtue < 10 && (
                                  <button
                                    onClick={async () => {
                                      const updated = advanceCharacter(character, {
                                        type: 'virtue',
                                        itemId: 'virtue',
                                        cost: 0
                                      });
                                      await updateCurrentCharacter(updated);
                                    }}
                                    className="px-4 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-500 text-white"
                                  >
                                    Increase Angst (free)
                                  </button>
                                )}
                              </>
                            ) : (
                              // Normal virtue system for non-Wraiths
                              <>
                                {character.stats.virtue > 0 && (
                                  <button
                                    onClick={async () => {
                                      const updated = reduceCharacter(character, {
                                        type: 'virtue',
                                        itemId: 'virtue'
                                      });
                                      await updateCurrentCharacter(updated);
                                    }}
                                    className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                                  >
                                    Remove Level
                                  </button>
                                )}
                                <button
                                  onClick={async () => {
                                    const cost = calculateXPCost(character, 'virtue');
                                    if (character.totalXP >= cost && canAdvanceAtCheckIn(character, 'virtue', 'virtue') && character.stats.virtue < 10) {
                                      const updated = advanceCharacter(character, {
                                        type: 'virtue',
                                        itemId: 'virtue',
                                        cost
                                      });
                                      await updateCurrentCharacter(updated);
                                    }
                                  }}
                                  className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                    character.totalXP >= 2 && canAdvanceAtCheckIn(character, 'virtue', 'virtue') && character.stats.virtue < 10
                                      ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                      : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                  }`}
                                  disabled={character.totalXP < 2 || !canAdvanceAtCheckIn(character, 'virtue', 'virtue') || character.stats.virtue >= 10}
                                >
                                  {character.stats.virtue >= 10 ? 'Maximum' : character.totalXP >= 2 && canAdvanceAtCheckIn(character, 'virtue', 'virtue') ? 'Advance' : 'Cannot Afford'}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>}
                </div>
              </div>

              {/* Merit Advancement - Column 3 */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Manage Merits</h3>
                <div className="space-y-3">
                  {getAvailableMerits(character, true)
                    .map(merit => {
                    const hasMerit = (character.merits || {})[merit.merit_id];
                    const cost = calculateXPCost(character, 'merit', merit.merit_id);
                    const canAfford = character.totalXP >= cost;
                    const prereq = getMeritPrereqStatus(character, merit.merit_id);
                    // For merits, we only check if they can afford it (no check-in limitations for merits)
                    const canAdvanceNow = canAfford && prereq.met;

                    return (
                      <div
                        key={merit.merit_id}
                        className={`p-3 rounded-lg border-2 transition-all duration-200 cursor-pointer ${
                          hasMerit
                            ? 'border-green-500 bg-green-500 bg-opacity-20 shadow-lg'
                            : !prereq.met
                              ? 'border-gray-700 bg-gray-800 bg-opacity-50 opacity-60'
                              : canAdvanceNow
                              ? 'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md hover:scale-[1.02]'
                              : canAfford
                                ? 'border-yellow-500 bg-yellow-500 bg-opacity-10 hover:border-yellow-400'
                                : 'border-gray-700 bg-gray-800 bg-opacity-50 opacity-60'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <h4 className="font-bold text-lg">
                                {merit.merit_name}
                                {merit.can_purchase_multiple === 'true' && hasMerit && (
                                  <span className="ml-2 text-sm text-blue-400">(Currently: {hasMerit})</span>
                                )}
                              </h4>
                              {hasMerit && merit.can_purchase_multiple !== 'true' && (
                                <div className="ml-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            <div className="mb-2">
                              {merit.can_purchase_multiple === 'true' && (
                                <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-green-600 text-green-100">
                                  Multiple
                                </span>
                              )}
                            </div>
                            
                            <p className="text-sm text-gray-300 mb-2">{isBastet2026(character) && merit.merit_id === 'umbral_affinity' ? 'Gain Step Sideways and reduce its meditation time to 30 seconds.' : merit.description}</p>
                            {merit.special_notes && (
                              <p className="text-xs text-yellow-400 italic">{merit.special_notes}</p>
                            )}
                            {!prereq.met && prereq.label && (
                              <p className="text-xs text-red-400 italic mt-1">⛔ {prereq.label}</p>
                            )}

                            {/* Cost indicator */}
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center">
                                <span className={`text-sm font-medium ${
                                  cost === 0 ? 'text-green-400' : 
                                  canAfford ? 'text-blue-400' : 'text-red-400'
                                }`}>
                                  Cost: {cost === 0 ? 'FREE' : `${cost} XP`}
                                </span>
                                {!canAfford && cost > 0 && (
                                  <span className="ml-2 text-xs text-red-400">
                                    (Need {cost - character.totalXP} more XP)
                                  </span>
                                )}
                              </div>
                              
                              <div className="flex gap-2">
                                {hasMerit && !(merit.merit_id === 'kinfolk' && character.subfaction === 'kinfolk') && (
                                  <button
                                    onClick={async () => {
                                      const updated = reduceCharacter(character, {
                                        type: 'merit',
                                        itemId: merit.merit_id
                                      });
                                      await updateCurrentCharacter(updated);
                                    }}
                                    className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                                  >
                                    Remove (+{calculateReductionRefund(character, 'merit', merit.merit_id)} XP)
                                  </button>
                                )}
                                {(!hasMerit || merit.can_purchase_multiple === 'true') && (
                                  <button
                                    onClick={async () => {
                                      if (canAdvanceNow) {
                                        const updated = advanceCharacter(character, {
                                          type: 'merit',
                                          itemId: merit.merit_id,
                                          cost
                                        });
                                        await updateCurrentCharacter(updated);
                                      }
                                    }}
                                    className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                      canAdvanceNow
                                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                        : canAfford
                                          ? 'bg-yellow-600 hover:bg-yellow-500 text-white'
                                          : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                    }`}
                                    disabled={!canAdvanceNow}
                                  >
                                    {canAdvanceNow ? 'Purchase' : !prereq.met ? 'Prerequisites Not Met' : canAfford ? 'Limit Reached' : 'Cannot Afford'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Already owned indicator - only show for non-stackable merits */}
                        {hasMerit && merit.can_purchase_multiple !== 'true' && (
                          <div className="mt-3 flex items-center justify-center">
                            <span className="text-green-400 font-medium text-sm">
                              ✓ Already Owned
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  
                  {getAvailableMerits(character, true)
                    .filter(merit => {
                      const hasMerit = (character.merits || {})[merit.merit_id];
                      const canPurchaseMultiple = merit.can_purchase_multiple === 'true';
                      return !hasMerit || canPurchaseMultiple;
                    }).length === 0 && (
                    <div className="col-span-2 text-center py-8">
                      <div className="text-gray-400 text-lg mb-2">No Merits Available</div>
                      <div className="text-gray-500 text-sm">
                        All available merits for your faction have been purchased. Only merits that allow multiple purchases (like Herd and Income) can be bought again.
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Starting Coin — freebie XP only; now handled by freebie wizard */}
              {(character.checkInCount || 0) === 0 && !character.freebieWizardComplete && (
                <div className={`${themeClasses.card} p-3 md:col-span-2 lg:col-span-3`}>
                  <h3 className="text-xl font-bold mb-1">Starting Coin</h3>
                  <p className="text-sm text-gray-400 mb-3">
                    Spend freebie XP on extra starting coin. All characters start with{' '}
                    <strong className="text-yellow-300">5 Silvers</strong> already allocated.
                    {character.faction === 'wraith' && ' Wraiths receive coin as Oboli (Silvers) and Bits (Coppers).'}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-3 bg-gray-700 rounded-lg p-3">
                      <div>
                        <div className="font-medium">{character.faction === 'wraith' ? '1 Obulus' : '1 Silver'}</div>
                        <div className="text-xs text-gray-400">= 12 {character.faction === 'wraith' ? 'Bits' : 'Copper'}</div>
                      </div>
                      <span className="text-blue-300 font-bold">3 XP</span>
                      <button
                        onClick={async () => {
                          if (character.totalXP < 3) { alert('Insufficient XP'); return; }
                          const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                          const xpEntry = { timestamp: new Date().toISOString(), type: 'loss', amount: 3, reason: `Purchased 1 ${character.faction === 'wraith' ? 'Obulus' : 'Silver'} (starting coin)`, previousTotal: character.totalXP, newTotal: character.totalXP - 3 };
                          await updateCurrentCharacter({ ...character, totalXP: character.totalXP - 3, xpSpent: character.xpSpent + 3, inventory: { ...inv, coin: { ...inv.coin, silvers: (inv.coin?.silvers || 0) + 1 } }, xpHistory: [...(character.xpHistory || []), xpEntry], lastModified: new Date().toISOString() });
                        }}
                        disabled={character.totalXP < 3}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded text-sm font-medium"
                      >Buy</button>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-700 rounded-lg p-3">
                      <div>
                        <div className="font-medium">4 {character.faction === 'wraith' ? 'Bits' : 'Copper'}</div>
                      </div>
                      <span className="text-blue-300 font-bold">1 XP</span>
                      <button
                        onClick={async () => {
                          if (character.totalXP < 1) { alert('Insufficient XP'); return; }
                          const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                          const xpEntry = { timestamp: new Date().toISOString(), type: 'loss', amount: 1, reason: `Purchased 4 ${character.faction === 'wraith' ? 'Bits' : 'Copper'} (starting coin)`, previousTotal: character.totalXP, newTotal: character.totalXP - 1 };
                          await updateCurrentCharacter({ ...character, totalXP: character.totalXP - 1, xpSpent: character.xpSpent + 1, inventory: { ...inv, coin: { ...inv.coin, coppers: (inv.coin?.coppers || 0) + 4 } }, xpHistory: [...(character.xpHistory || []), xpEntry], lastModified: new Date().toISOString() });
                        }}
                        disabled={character.totalXP < 1}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded text-sm font-medium"
                      >Buy</button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Coin can only be purchased with freebie XP (before first Check-In). Use the Inventory tab to manage coin manually at any time.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'powers' && (
            <div className="grid lg:grid-cols-2 gap-5">
              {/* Current Powers - Left Column */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Current Powers</h3>
                <div className="space-y-4 max-h-[800px] overflow-y-auto">
                  {Object.entries(character.powers || {}).map(([treeId, levels]) => {
                    const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                    if (!tree) return null;
                    const isDormant = isTreeDormant(character, tree);

                    return (
                      <div
                        key={treeId}
                        className={`p-3 rounded-lg border-2 shadow-lg transition-all duration-200 ${
                          isDormant
                            ? 'border-amber-500 bg-amber-500 bg-opacity-10'
                            : 'border-green-500 bg-green-500 bg-opacity-20'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <h4 className="font-bold text-lg capitalize">{formatDisplayText(tree.tree_name)}</h4>
                              {isDormant ? (
                                <span className="ml-2 px-2 py-0.5 text-xs font-semibold bg-amber-500 bg-opacity-20 text-amber-300 border border-amber-500 rounded-full uppercase tracking-wider">
                                  Dormant
                                </span>
                              ) : (
                                <div className="ml-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            
                            <div className="space-y-3">
                              {[1, 2, 3].map(level => {
                                const hasLevel = levels[level];
                                const powers = tree[`level${level}_powers`]?.split('|') || [];
                                
                                return (
                                  <div key={level} className={`p-3 rounded border ${
                                    hasLevel 
                                      ? 'border-green-400 bg-green-400 bg-opacity-20' 
                                      : 'border-gray-600 bg-gray-700 bg-opacity-30 opacity-50'
                                  }`}>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center">
                                        <div className={`w-4 h-4 rounded-full mr-2 ${
                                          hasLevel ? 'bg-green-500' : 'bg-gray-600'
                                        }`} />
                                        <span className="font-medium">Level {level}</span>
                                      </div>
                                      {hasLevel && (
                                        <button
                                          onClick={async () => {
                                            const updated = reduceCharacter(character, {
                                              type: 'power',
                                              itemId: treeId,
                                              level: level
                                            });
                                            await updateCurrentCharacter(updated);
                                          }}
                                          className="px-3 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 text-white"
                                        >
                                          Remove (+{calculateReductionRefund(character, 'power', treeId, level)} XP)
                                        </button>
                                      )}
                                    </div>
                                    <div className="text-sm text-gray-300">
                                      {powers.join(', ')}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {Object.keys(character.powers || {}).length === 0 && (
                    <div className="text-center py-8">
                      <div className="text-gray-400 text-lg mb-2">No Powers Learned</div>
                      <div className="text-gray-500 text-sm">
                        Start by learning powers from the available trees on the right
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Available Power Trees - Right Column */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Learn New Powers</h3>
                <div className="max-h-[800px] overflow-y-auto space-y-4">
                  {/* Innate Trees - ensure ghouls display their three innate trees */}
                  {(() => {
                    const innateTreeIds = character.faction === 'human' && character.subfaction === 'ghoul' && (!character.innateTreeIds || !character.innateTreeIds.includes('celerity')) 
                      ? ['celerity', 'fortitude', 'potence'] 
                      : character.innateTreeIds || [];
                    
                    return innateTreeIds.length > 0 ? (
                      <div>
                        <h4 className="font-medium text-green-400 mb-2">Innate Power Trees (3/6/9 XP)</h4>
                        <div className="space-y-3">
                          {innateTreeIds.map(treeId => {
                            const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                            if (!tree) return null;

                            const currentLevels = character.powers[treeId] || {};
                            const hasAnyLevel = Object.keys(currentLevels).length > 0;
                            const isDormant = isTreeDormant(character, tree);

                            return (
                              <div
                                key={treeId}
                                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                                  isDormant
                                    ? 'border-amber-500 bg-amber-500 bg-opacity-10'
                                    : hasAnyLevel
                                      ? 'border-green-500 bg-green-500 bg-opacity-20 shadow-lg'
                                      : 'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md'
                                }`}
                              >
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <div className="flex items-center mb-2">
                                      <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                                      {isDormant ? (
                                        <span className="ml-2 px-2 py-0.5 text-xs font-semibold bg-amber-500 bg-opacity-20 text-amber-300 border border-amber-500 rounded-full uppercase tracking-wider">
                                          Dormant
                                        </span>
                                      ) : hasAnyLevel && (
                                        <div className="ml-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                          <span className="text-white text-sm">✓</span>
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="space-y-3">
                                      {[1, 2, 3].map(level => {
                                        const hasLevel = currentLevels[level];
                                        const canLearn = canLearnPower(character, treeId, level);
                                        const isRedundant = isRedundantPower(character, treeId, level);
                                        const cost = isRedundant ? 0 : calculateXPCost(character, 'power', treeId, level);
                                        const canAfford = character.totalXP >= cost;
                                        const canAdvanceNow = canLearn && canAfford && canAdvanceAtCheckIn(character, 'power', treeId);
                                        
                                        const powers = tree[`level${level}_powers`]?.split('|') || [];
                                        
                                        if (hasLevel) {
                                          return (
                                            <div key={level} className="p-3 rounded border border-green-400 bg-green-400 bg-opacity-20">
                                              <div className="flex items-center mb-2">
                                                <div className="w-4 h-4 rounded-full mr-2 bg-green-500" />
                                                <span className="font-medium">Level {level} - Learned</span>
                                              </div>
                                              <div className="text-sm text-gray-300">
                                                {powers.join(', ')}
                                              </div>
                                            </div>
                                          );
                                        }
                                        
                                        return (
                                          <div key={level} className={`p-3 rounded border transition-all ${
                                            canAdvanceNow
                                              ? 'border-blue-400 bg-blue-400 bg-opacity-10 hover:bg-blue-400 hover:bg-opacity-20'
                                              : canAfford
                                                ? 'border-yellow-500 bg-yellow-500 bg-opacity-10'
                                                : 'border-gray-600 bg-gray-700 bg-opacity-30 opacity-60'
                                          }`}>
                                            <div className="flex items-center justify-between mb-2">
                                              <div className="flex items-center">
                                                <div className="w-4 h-4 rounded-full mr-2 bg-gray-600" />
                                                <span className="font-medium">Level {level}</span>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <span className={`text-sm font-medium ${
                                                  cost === 0 ? 'text-green-400' : 
                                                  canAfford ? 'text-blue-400' : 'text-red-400'
                                                }`}>
                                                  {cost === 0 ? 'FREE' : `${cost} XP`}
                                                </span>
                                                {!canAfford && cost > 0 && (
                                                  <span className="text-xs text-red-400">
                                                    (Need {cost - character.totalXP} more XP)
                                                  </span>
                                                )}
                                                <button
                                                  onClick={async () => {
                                                    const updated = advanceCharacter(character, {
                                                      type: 'power',
                                                      itemId: treeId,
                                                      level,
                                                      cost
                                                    });
                                                    await updateCurrentCharacter(updated);
                                                  }}
                                                  className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                                    canAdvanceNow
                                                      ? isRedundant 
                                                        ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-md hover:shadow-lg' 
                                                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                                      : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                                  }`}
                                                  disabled={!canAdvanceNow}
                                                >
                                                  {canAdvanceNow ? 'Learn' : canAfford ? 'Limit Reached' : 'Cannot Afford'}
                                                </button>
                                              </div>
                                            </div>
                                            <div className="text-sm text-gray-300">
                                              {powers.join(', ')}
                                            </div>
                                            {isRedundant && (
                                              <div className="mt-2 text-xs text-yellow-400 italic">
                                                ⚡ Redundant power - free due to existing knowledge!
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null;
                  })()}

                  {/* Faction Powers */}
                  <div>
                    <h4 className="font-medium text-blue-400 mb-2">
                      {character.faction === 'human' && character.subfaction === 'kinfolk' 
                        ? 'Shifter Powers (Innate: 3/6/9 XP, Learned: 6/9/12 XP)' 
                        : character.faction === 'human' && character.subfaction === 'sorcerer'
                        ? 'Sorcerer Powers (Sorcerer Trees: 3/6/9 XP, Fallen Paths: 6/9/12 XP, Fellowship Trees: 6/9/12 XP)'
                          : character.faction === 'human' && character.subfaction === 'faithful'
                            ? 'Faithful Bounty Powers (3/6/9 XP)'
                            : character.faction === 'human' && character.subfaction === 'claimed_drone'
                              ? `Claimed Drone Powers (Weaver Trees: 3/6/9 XP${character.originalSubfaction ? `, Original ${formatDisplayText(character.originalSubfaction)} Powers: Original Costs` : ''})`
                              : character.faction === 'human' && character.subfaction === 'claimed_fomori'
                              ? `Claimed Fomori Powers (Bane Trees: 3/6/9 XP${character.originalSubfaction ? `, Original ${formatDisplayText(character.originalSubfaction)} Powers: Original Costs` : ''})`
                              : character.faction === 'human' && character.subfaction === 'claimed_gorgon'
                              ? `Claimed Gorgon Powers (Gorgon Tree: 3/6/9 XP${character.originalSubfaction ? `, Original ${formatDisplayText(character.originalSubfaction)} Powers: Original Costs` : ''})`
                              : character.faction === 'human' && character.subfaction === 'commoner'
                              ? 'Commoner Talent Trees (Innate: 3/6/9 XP, Other Talents: 6/9/12 XP)'
                              : 'Faction Powers (6/9/12 XP)'
                      }
                    </h4>
                    {character.faction === 'human' && character.subfaction === 'kinfolk' && (
                      <div className="mb-2 p-3 bg-blue-600 bg-opacity-20 rounded-lg">
                        <div className="text-blue-300 text-sm">
                          💡 <strong>Gifted Kinfolk:</strong> You can learn shifter powers during advancement. Your innate trees cost 3/6/9 XP, while other shifter powers cost 6/9/12 XP. Sorcerer powers are not available.
                        </div>
                      </div>
                    )}
                    {character.faction === 'human' && character.subfaction === 'sorcerer' && (
                      <div className="mb-2 p-3 bg-purple-600 bg-opacity-20 rounded-lg">
                        <div className="text-purple-300 text-sm">
                          💫 <strong>Sorcerer:</strong> Your chosen Sorcerer Trees cost 3/6/9 XP as innate powers. Fallen Paths (Death, Demonology, Madness, Ruin) and all Fellowship Trees cost 6/9/12 XP as learned powers. Fellowship powers ({character.fellowship ? formatDisplayText(gameData.powerTrees.find(t => t.tree_id === character.fellowship)?.tree_name) || 'None' : 'None'}) provide your specialized magical training.
                        </div>
                      </div>
                    )}
                    {character.faction === 'human' && character.subfaction === 'faithful' && (
                      <div className="mb-2 p-3 bg-yellow-600 bg-opacity-20 rounded-lg">
                        <div className="text-yellow-300 text-sm">
                          ⚡ <strong>Faithful:</strong> Divine covenant restricts you to your chosen bounty tree ({character.innateTreeIds.length > 0 ? gameData.powerTrees.find(t => t.tree_id === character.innateTreeIds[0])?.tree_name || 'None' : 'None'}). You cannot learn other magical traditions - all powers cost 3/6/9 XP from your bounty tree only.
                        </div>
                      </div>
                    )}
                    {character.faction === 'human' && character.subfaction === 'claimed_drone' && (
                      <div className="mb-2 p-3 bg-cyan-600 bg-opacity-20 rounded-lg">
                        <div className="text-cyan-300 text-sm">
                          🕷️ <strong>Claimed Drone:</strong> Pattern Web binding gives you access to all Weaver paradigms (Stasis, Weaver, Onesong) as innate trees costing 3/6/9 XP. {character.originalSubfaction ? `You retain access to your original ${formatDisplayText(character.originalSubfaction)} powers at their original costs.` : 'If you had prior supernatural heritage, that would also remain at its original costs.'}
                        </div>
                      </div>
                    )}
                    {character.faction === 'human' && character.subfaction === 'claimed_fomori' && (
                      <div className="mb-2 p-3 bg-red-600 bg-opacity-20 rounded-lg">
                        <div className="text-red-300 text-sm">
                          👹 <strong>Claimed Fomori:</strong> Bane possession grants access to all Bane manifestations (Enticer, Ferectori, Gorehound, Toad) at innate costs (3/6/9 XP). {character.originalSubfaction ? `You retain access to your original ${formatDisplayText(character.originalSubfaction)} powers at their original costs.` : 'If you had prior supernatural heritage, that would also remain at its original costs.'}
                        </div>
                      </div>
                    )}
                    {character.faction === 'human' && character.subfaction === 'claimed_gorgon' && (
                      <div className="mb-2 p-3 bg-purple-600 bg-opacity-20 rounded-lg">
                        <div className="text-purple-300 text-sm">
                          👁️ <strong>Claimed Gorgon:</strong> Dream reality binding grants access to Gorgon manifestation at innate costs (3/6/9 XP). {character.originalSubfaction ? `You retain access to your original ${formatDisplayText(character.originalSubfaction)} powers at their original costs.` : 'If you had prior supernatural heritage, that would also remain at its original costs.'}
                        </div>
                      </div>
                    )}
                    {character.faction === 'human' && character.subfaction === 'commoner' && (
                      <div className="mb-2 p-3 bg-green-600 bg-opacity-20 rounded-lg">
                        <div className="text-green-300 text-sm">
                          💪 <strong>Commoner:</strong> Natural human talents can be developed. Your innate talent ({character.innateTreeIds.length > 0 ? gameData.powerTrees.find(t => t.tree_id === character.innateTreeIds[0])?.tree_name || 'None' : 'None'}) costs 3/6/9 XP, other talent trees cost 6/9/12 XP.
                        </div>
                      </div>
                    )}
                    <div className="space-y-3">
                      {gameData.powerTrees
                        .filter(tree => {
                          if (character.faction === 'shifter') return canShareShifterTree(character, tree);
                          // Special handling for Gifted Kinfolk - they can learn shifter powers, NOT sorcerer
                          if (character.faction === 'human' && character.subfaction === 'kinfolk') {
                            return tree.faction === 'shifter' && 
                                   !tree.tree_id.includes('sorcerer'); // Explicitly exclude sorcerer trees
                          }
                          // Helper: trees accessible from a given original subfaction (excludes any claimed trees)
                          const isOriginalSubfactionTree = (origSubfaction) => {
                            if (origSubfaction === 'sorcerer') {
                              return tree.group === 'sorcerer' || tree.group === 'fellowship' || tree.group === 'fallen_path';
                            } else if (origSubfaction === 'ghoul') {
                              return tree.faction === 'vampire';
                            } else if (origSubfaction === 'kinfolk') {
                              return tree.faction === 'shifter';
                            } else if (origSubfaction === 'commoner') {
                              return tree.group === 'talent';
                            } else if (origSubfaction === 'faithful') {
                              return character.innateTreeIds.includes(tree.tree_id);
                            }
                            return false;
                          };

                          // Special handling for Sorcerers - Sorcerer/Fellowship/Fallen Path only, never claimed trees
                          if (character.faction === 'human' && character.subfaction === 'sorcerer') {
                            return tree.group === 'sorcerer' || tree.group === 'fellowship' || tree.group === 'fallen_path';
                          }
                          // Special handling for Faithful - only their chosen bounty tree
                          if (character.faction === 'human' && character.subfaction === 'faithful') {
                            return character.innateTreeIds.includes(tree.tree_id);
                          }
                          // Special handling for Ghouls - vampire powers only
                          if (character.faction === 'human' && character.subfaction === 'ghoul') {
                            return tree.faction === 'vampire';
                          }
                          // Special handling for Claimed Drones - drone trees + original subfaction (no other claimed trees)
                          if (character.faction === 'human' && character.subfaction === 'claimed_drone') {
                            const isOwnTree = tree.group === 'claimed_drone';
                            return isOwnTree || (character.originalSubfaction ? isOriginalSubfactionTree(character.originalSubfaction) : false);
                          }
                          // Special handling for Claimed Fomori - fomori trees + original subfaction (no other claimed trees)
                          if (character.faction === 'human' && character.subfaction === 'claimed_fomori') {
                            const isOwnTree = tree.group === 'claimed_fomori';
                            return isOwnTree || (character.originalSubfaction ? isOriginalSubfactionTree(character.originalSubfaction) : false);
                          }
                          // Special handling for Claimed Gorgon - gorgon tree + original subfaction (no other claimed trees)
                          if (character.faction === 'human' && character.subfaction === 'claimed_gorgon') {
                            const isOwnTree = tree.group === 'claimed_gorgon';
                            return isOwnTree || (character.originalSubfaction ? isOriginalSubfactionTree(character.originalSubfaction) : false);
                          }
                          // Special handling for Commoner - Talent Trees only
                          if (character.faction === 'human' && character.subfaction === 'commoner') {
                            return tree.group === 'talent';
                          }
                          // Normal faction filtering for everyone else
                          return tree.faction === character.faction;
                        })
                        .filter(tree => {
                          // Exclude trees that are already shown in the innate section to avoid duplication
                          return !character.innateTreeIds.includes(tree.tree_id);
                        })
                        .filter(tree => {
                          // Only show trees that have available levels to purchase
                          const currentLevels = character.powers[tree.tree_id] || {};
                          const hasLevel1 = currentLevels[1];
                          const hasLevel2 = currentLevels[2];
                          const hasLevel3 = currentLevels[3];
                          
                          // Show if any level is missing
                          return !hasLevel1 || !hasLevel2 || !hasLevel3;
                        })
                        .sort((a, b) => {
                          const order = { clan_innate: 0, common: 1, thaumaturgy: 2, auspice: 0, breed: 1, tribe_gift: 2, fera_gift: 3, arcanos: 0, sorcerer: 0, fellowship: 1, bounty: 2, talent: 3, fallen_path: 90, wyrm_gift: 91, dark_arcanos: 92, dark_thaumaturgy: 93, claimed_drone: 94, claimed_fomori: 95, claimed_gorgon: 96 };
                          const orderDiff = (order[a.group] ?? 50) - (order[b.group] ?? 50);
                          if (orderDiff !== 0) return orderDiff;
                          return a.tree_name.localeCompare(b.tree_name);
                        })
                        .reduce((acc, tree) => {
                          const last = acc[acc.length - 1];
                          if (!last || last.group !== tree.group) {
                            acc.push({ group: tree.group, trees: [tree] });
                          } else {
                            last.trees.push(tree);
                          }
                          return acc;
                        }, [])
                        .map(({ group, trees }) => {
                          const CORRUPT_GROUPS = new Set(['fallen_path', 'wyrm_gift', 'dark_arcanos', 'dark_thaumaturgy', 'claimed_drone', 'claimed_fomori', 'claimed_gorgon']);
                          const GROUP_LABELS = { clan_innate: 'Clan Disciplines', common: 'Common Disciplines', thaumaturgy: 'Thaumaturgy', auspice: 'Auspice', breed: 'Breed', tribe_gift: 'Tribe Gifts', fera_gift: 'Fera Gifts', arcanos: 'Arcanoi Trees', sorcerer: 'Sorcerer Trees', fellowship: 'Fellowship Trees', bounty: 'Bounty Trees', talent: 'Talent Trees', fallen_path: 'Fallen Paths', wyrm_gift: 'Wyrm Gifts', dark_arcanos: 'Dark Arcanoi Trees', dark_thaumaturgy: 'Dark Thaumaturgy', claimed_drone: 'Claimed (Drone)', claimed_fomori: 'Claimed (Fomori)', claimed_gorgon: 'Claimed (Gorgon)' };
                          const isCorruptGroup = CORRUPT_GROUPS.has(group);
                          return (
                            <div key={group} className="mb-6">
                              <h5 className={`text-xs font-semibold uppercase tracking-widest mb-3 pb-1 border-b ${
                                isCorruptGroup ? 'text-red-400 border-red-800' : 'text-blue-300 border-blue-800'
                              }`}>
                                {isAnanasi2026(character) && group === 'tribe_gift' ? 'Aspect Gifts' : isAnanasi2026(character) && group === 'auspice' ? 'Faction Gifts' : isBastet2026(character) && group === 'auspice' ? 'Pryio Gifts' : GROUP_LABELS[group] || group}
                              </h5>
                              <div className="space-y-3">
                                {trees.map(tree => {
                                  const currentLevels = character.powers[tree.tree_id] || {};
                                  const hasAnyLevel = Object.keys(currentLevels).length > 0;
                                  const isDormant = isTreeDormant(character, tree);
                                  const isCorruptTree = isCorruptGroup && !isGrondrInnateBane(character, tree.tree_id);
                                  return (
                                    <div
                                      key={tree.tree_id}
                                      className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                                        isDormant
                                          ? 'border-amber-500 bg-amber-500 bg-opacity-10'
                                          : hasAnyLevel
                                            ? isCorruptTree
                                              ? 'border-red-500 bg-red-500 bg-opacity-20 shadow-lg'
                                              : 'border-green-500 bg-green-500 bg-opacity-20 shadow-lg'
                                            : isCorruptTree
                                              ? 'border-red-800 bg-red-900 bg-opacity-20 hover:border-red-600 hover:bg-red-800 hover:bg-opacity-20 hover:shadow-md'
                                              : 'border-blue-400 bg-blue-400 bg-opacity-10 hover:border-blue-300 hover:bg-blue-400 hover:bg-opacity-20 hover:shadow-md'
                                      }`}
                                    >
                                      <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                          <div className="flex items-center mb-2">
                                            <h5 className="font-bold text-lg capitalize">{tree.tree_name}</h5>
                                            {isDormant ? (
                                              <span className="ml-2 px-2 py-0.5 text-xs font-semibold bg-amber-500 bg-opacity-20 text-amber-300 border border-amber-500 rounded-full uppercase tracking-wider">
                                                Dormant
                                              </span>
                                            ) : hasAnyLevel && (
                                              <div className={`ml-2 w-6 h-6 rounded-full flex items-center justify-center ${isCorruptTree ? 'bg-red-500' : 'bg-green-500'}`}>
                                                <span className="text-white text-sm">✓</span>
                                              </div>
                                            )}
                                          </div>

                                          <div className="space-y-3">
                                            {[1, 2, 3].map(level => {
                                              const hasLevel = currentLevels[level];
                                              const canLearn = canLearnPower(character, tree.tree_id, level);
                                              const isRedundant = isRedundantPower(character, tree.tree_id, level);
                                              const cost = isRedundant ? 0 : calculateXPCost(character, 'power', tree.tree_id, level);
                                              const canAfford = character.totalXP >= cost;
                                              const canAdvanceNow = canLearn && canAfford && canAdvanceAtCheckIn(character, 'power', tree.tree_id);

                                              const powers = tree[`level${level}_powers`]?.split('|') || [];

                                              if (hasLevel) {
                                                return (
                                                  <div key={level} className="p-3 rounded border border-green-400 bg-green-400 bg-opacity-20">
                                                    <div className="flex items-center mb-2">
                                                      <div className="w-4 h-4 rounded-full mr-2 bg-green-500" />
                                                      <span className="font-medium">Level {level} - Learned</span>
                                                    </div>
                                                    <div className="text-sm text-gray-300">
                                                      {powers.join(', ')}
                                                    </div>
                                                  </div>
                                                );
                                              }

                                              return (
                                                <div key={level} className={`p-3 rounded border transition-all ${
                                                  canAdvanceNow
                                                    ? 'border-blue-400 bg-blue-400 bg-opacity-10 hover:bg-blue-400 hover:bg-opacity-20'
                                                    : canAfford
                                                      ? 'border-yellow-500 bg-yellow-500 bg-opacity-10'
                                                      : 'border-gray-600 bg-gray-700 bg-opacity-30 opacity-60'
                                                }`}>
                                                  <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center">
                                                      <div className="w-4 h-4 rounded-full mr-2 bg-gray-600" />
                                                      <span className="font-medium">Level {level}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                      <span className={`text-sm font-medium ${
                                                        cost === 0 ? 'text-green-400' :
                                                        canAfford ? 'text-blue-400' : 'text-red-400'
                                                      }`}>
                                                        {cost === 0 ? 'FREE' : `${cost} XP`}
                                                      </span>
                                                      {!canAfford && cost > 0 && (
                                                        <span className="text-xs text-red-400">
                                                          (Need {cost - character.totalXP} more XP)
                                                        </span>
                                                      )}
                                                      <button
                                                        onClick={async () => {
                                                          const updated = advanceCharacter(character, {
                                                            type: 'power',
                                                            itemId: tree.tree_id,
                                                            level,
                                                            cost
                                                          });
                                                          await updateCurrentCharacter(updated);
                                                        }}
                                                        className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                                          canAdvanceNow
                                                            ? isRedundant
                                                              ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-md hover:shadow-lg'
                                                              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-lg'
                                                            : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                                        }`}
                                                        disabled={!canAdvanceNow}
                                                      >
                                                        {canAdvanceNow ? 'Learn' : canAfford ? 'Limit Reached' : 'Cannot Afford'}
                                                      </button>
                                                    </div>
                                                  </div>
                                                  <div className="text-sm text-gray-300">
                                                    {powers.join(', ')}
                                                  </div>
                                                  {isRedundant && (
                                                    <div className="mt-2 text-xs text-yellow-400 italic">
                                                      ⚡ Redundant power - free due to existing knowledge!
                                                    </div>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                  {/* Claimed Status Powers */}
                  {character.claimedStatus && character.claimedInnateTreeIds && character.claimedInnateTreeIds.length > 0 && (
                    <div>
                      <h4 className="font-medium text-purple-400 mb-2 mt-6">
                        Claimed {character.claimedStatus.charAt(0).toUpperCase() + character.claimedStatus.slice(1)} Powers (Innate: 3/6/9 XP)
                      </h4>
                      <div className="mb-3 p-3 bg-purple-600 bg-opacity-20 rounded-lg">
                        <div className="text-purple-300 text-sm">
                          🔗 <strong>Dual Heritage:</strong> Your {character.claimedStatus} claimed status grants access to these power trees at innate costs.
                        </div>
                      </div>
                      <div className="space-y-3">
                        {character.claimedInnateTreeIds.map(treeId => {
                          const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                          if (!tree) return null;
                          
                          const currentLevels = character.powers[treeId] || {};
                          const hasAnyLevel = Object.keys(currentLevels).length > 0;
                          
                          return (
                            <div 
                              key={treeId} 
                              className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                                hasAnyLevel
                                  ? 'border-purple-500 bg-purple-500 bg-opacity-20 shadow-lg'
                                  : 'border-purple-400 bg-purple-400 bg-opacity-10 hover:border-purple-300 hover:bg-purple-400 hover:bg-opacity-20 hover:shadow-md'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center mb-2">
                                    <h5 className="font-bold text-lg capitalize">{formatDisplayText(tree.tree_name)}</h5>
                                    {hasAnyLevel && (
                                      <div className="ml-2 w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-sm">✓</span>
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="space-y-3">
                                    {[1, 2, 3].map(level => {
                                      const hasLevel = currentLevels[level];
                                      const powers = tree[`level${level}_powers`]?.split('|') || [];
                                      const cost = calculateXPCost(character, 'power', treeId, level);
                                      const canAfford = character.totalXP >= cost;
                                      const canLearnLevel = canLearnPower(character, treeId, level);
                                      const canAdvanceNow = canAfford && canLearnLevel;
                                      const isRedundant = isRedundantPower(character, treeId, level);
                                      
                                      return (
                                        <div key={level} className={`p-3 rounded border ${
                                          hasLevel 
                                            ? 'border-purple-400 bg-purple-400 bg-opacity-20' 
                                            : canAdvanceNow
                                              ? 'border-purple-300 bg-purple-300 bg-opacity-10 hover:bg-purple-300 hover:bg-opacity-20'
                                              : 'border-gray-600 bg-gray-700 bg-opacity-30 opacity-50'
                                        }`}>
                                          <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center">
                                              <div className={`w-4 h-4 rounded-full mr-2 ${
                                                hasLevel ? 'bg-purple-500' : canAdvanceNow ? 'bg-purple-300' : 'bg-gray-600'
                                              }`} />
                                              <span className="font-medium">Level {level}</span>
                                              <span className={`ml-2 text-sm ${
                                                isRedundant ? 'text-yellow-400' : cost === 0 ? 'text-green-400' : 'text-gray-400'
                                              }`}>
                                                ({isRedundant ? 'FREE' : cost === 0 ? 'FREE' : `${cost} XP`})
                                              </span>
                                            </div>
                                            {!hasLevel && (
                                              <button
                                                onClick={async () => {
                                                  const updated = advanceCharacter(character, {
                                                    type: 'power',
                                                    itemId: treeId,
                                                    level: level,
                                                    cost: isRedundant ? 0 : cost,
                                                    redundant: isRedundant
                                                  });
                                                  await updateCurrentCharacter(updated);
                                                }}
                                                className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                                  canAdvanceNow
                                                    ? isRedundant 
                                                      ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-md hover:shadow-lg' 
                                                      : 'bg-purple-600 hover:bg-purple-500 text-white shadow-md hover:shadow-lg'
                                                    : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                                }`}
                                                disabled={!canAdvanceNow}
                                              >
                                                {canAdvanceNow ? 'Learn' : canAfford ? 'Limit Reached' : 'Cannot Afford'}
                                              </button>
                                            )}
                                          </div>
                                          <div className="text-sm text-gray-300">
                                            {powers.join(', ')}
                                          </div>
                                          {isRedundant && (
                                            <div className="mt-2 text-xs text-yellow-400 italic">
                                              ⚡ Redundant power - free due to existing knowledge!
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Original Heritage Powers (Mixed Subfaction) */}
                  {character.mixedSubfaction && (
                    <div>
                      <h4 className="font-medium text-orange-400 mb-2 mt-6">
                        Original Heritage Powers ({character.mixedSubfaction === 'kinfolk' ? 'Former Gifted Kinfolk' : 'Former ' + character.mixedSubfaction.charAt(0).toUpperCase() + character.mixedSubfaction.slice(1)} - Innate: 3/6/9 XP)
                      </h4>
                      <div className="mb-3 p-3 bg-orange-600 bg-opacity-20 rounded-lg">
                        <div className="text-orange-300 text-sm">
                          🔗 <strong>Dual Heritage:</strong> Your original supernatural nature remains accessible at innate costs. You were a {character.mixedSubfaction === 'kinfolk' ? 'Gifted Kinfolk' : character.mixedSubfaction} before being {character.subfaction === 'claimed_gorgon' ? 'claimed by dream entities' : 'possessed by a Bane spirit'}.
                        </div>
                      </div>
                      <div className="space-y-3">
                        {gameData.powerTrees
                          .filter(tree => {
                            // Filter based on mixed subfaction type
                            if (character.mixedSubfaction === 'sorcerer') {
                              return tree.faction === 'human' && 
                                ['animal', 'body', 'curse', 'healer', 'mind', 'patterns', 'perception', 'protection', 'spirit', 'warrior'].includes(tree.tree_id);
                            }
                            if (character.mixedSubfaction === 'ghoul') {
                              return tree.faction === 'vampire';
                            }
                            if (character.mixedSubfaction === 'kinfolk') {
                              return tree.faction === 'shifter';
                            }
                            return false;
                          })
                          .filter(tree => {
                            // Only show trees that have available levels to purchase
                            const currentLevels = character.powers[tree.tree_id] || {};
                            const hasLevel1 = currentLevels[1];
                            const hasLevel2 = currentLevels[2];
                            const hasLevel3 = currentLevels[3];
                            
                            // Show if any level is missing
                            return !hasLevel1 || !hasLevel2 || !hasLevel3;
                          })
                          .map(tree => {
                            const currentLevels = character.powers[tree.tree_id] || {};
                            const hasAnyLevel = Object.keys(currentLevels).length > 0;
                            
                            return (
                              <div 
                                key={tree.tree_id} 
                                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                                  hasAnyLevel
                                    ? 'border-orange-500 bg-orange-500 bg-opacity-20 shadow-lg'
                                    : 'border-orange-400 bg-orange-400 bg-opacity-10 hover:border-orange-300 hover:bg-orange-400 hover:bg-opacity-20 hover:shadow-md'
                                }`}
                              >
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <div className="flex items-center mb-2">
                                      <h5 className="font-bold text-lg capitalize">{formatDisplayText(tree.tree_name)}</h5>
                                      {hasAnyLevel && (
                                        <div className="ml-2 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                                          <span className="text-white text-sm">✓</span>
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="space-y-3">
                                      {[1, 2, 3].map(level => {
                                        const hasLevel = currentLevels[level];
                                        const powers = tree[`level${level}_powers`]?.split('|') || [];
                                        const cost = calculateXPCost(character, 'power', tree.tree_id, level);
                                        const canAfford = character.totalXP >= cost;
                                        const canLearnLevel = canLearnPower(character, tree.tree_id, level);
                                        const canAdvanceNow = canAfford && canLearnLevel;
                                        const isRedundant = isRedundantPower(character, tree.tree_id, level);
                                        
                                        return (
                                          <div key={level} className={`p-3 rounded border ${
                                            hasLevel 
                                              ? 'border-orange-400 bg-orange-400 bg-opacity-20' 
                                              : canAdvanceNow
                                                ? 'border-orange-300 bg-orange-300 bg-opacity-10 hover:bg-orange-300 hover:bg-opacity-20'
                                                : 'border-gray-600 bg-gray-700 bg-opacity-30 opacity-50'
                                          }`}>
                                            <div className="flex items-center justify-between mb-2">
                                              <div className="flex items-center">
                                                <div className={`w-4 h-4 rounded-full mr-2 ${
                                                  hasLevel ? 'bg-orange-500' : canAdvanceNow ? 'bg-orange-300' : 'bg-gray-600'
                                                }`} />
                                                <span className="font-medium">Level {level}</span>
                                                <span className={`ml-2 text-sm ${
                                                  isRedundant ? 'text-yellow-400' : cost === 0 ? 'text-green-400' : 'text-gray-400'
                                                }`}>
                                                  ({isRedundant ? 'FREE' : cost === 0 ? 'FREE' : `${cost} XP`})
                                                </span>
                                              </div>
                                              {!hasLevel && (
                                                <button
                                                  onClick={async () => {
                                                    const updated = advanceCharacter(character, {
                                                      type: 'power',
                                                      itemId: tree.tree_id,
                                                      level: level,
                                                      cost: isRedundant ? 0 : cost,
                                                      redundant: isRedundant
                                                    });
                                                    await updateCurrentCharacter(updated);
                                                  }}
                                                  className={`px-4 py-2 rounded font-medium text-sm transition-all ${
                                                    canAdvanceNow
                                                      ? isRedundant 
                                                        ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-md hover:shadow-lg' 
                                                        : 'bg-orange-600 hover:bg-orange-500 text-white shadow-md hover:shadow-lg'
                                                      : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                                  }`}
                                                  disabled={!canAdvanceNow}
                                                >
                                                  {canAdvanceNow ? 'Learn' : canAfford ? 'Limit Reached' : 'Cannot Afford'}
                                                </button>
                                              )}
                                            </div>
                                            <div className="text-sm text-gray-300">
                                              {powers.join(', ')}
                                            </div>
                                            {isRedundant && (
                                              <div className="mt-2 text-xs text-yellow-400 italic">
                                                ⚡ Redundant power - free due to existing knowledge!
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                      {gameData.powerTrees
                        .filter(tree => {
                          // Special handling for Gifted Kinfolk - they can learn shifter powers, NOT sorcerer
                          if (character.faction === 'human' && character.subfaction === 'kinfolk') {
                            return tree.faction === 'shifter' && 
                                   !tree.tree_id.includes('sorcerer'); // Explicitly exclude sorcerer trees
                          }
                          // Normal faction filtering for everyone else
                          return tree.faction === character.faction;
                        })
                        .filter(tree => {
                          // Only show trees that have available levels to purchase
                          const currentLevels = character.powers[tree.tree_id] || {};
                          const hasLevel1 = currentLevels[1];
                          const hasLevel2 = currentLevels[2];
                          const hasLevel3 = currentLevels[3];
                          
                          // Show if any level is missing
                          return !hasLevel1 || !hasLevel2 || !hasLevel3;
                        }).length === 0 && (
                        <div className="text-center py-8">
                          <div className="text-gray-400 text-lg mb-2">No Power Trees Available</div>
                          <div className="text-gray-500 text-sm">
                            All available power trees for your faction have been fully learned.
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className={`${themeClasses.card} p-5`}>
              <h3 className="text-xl font-bold mb-2">Advancement History</h3>
              {character.advancementHistory.length > 0 ? (
                <div className="space-y-2">
                  {character.advancementHistory.map((advancement, index) => (
                    <div key={index} className="flex items-center justify-between py-2 border-b border-gray-700">
                      <div>
                        <span className="font-medium">Check-in {advancement.checkIn}:</span>
                        <span className="ml-2">{advancement.type} - {advancement.itemId}</span>
                        {advancement.level && <span className="ml-1">(Level {advancement.level})</span>}
                        {advancement.redundant && (
                          <span className="ml-2 px-2 py-0.5 bg-yellow-600 rounded text-xs">REDUNDANT</span>
                        )}
                      </div>
                      <span className={`font-medium ${advancement.cost === 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {advancement.cost === 0 ? 'FREE' : `-${advancement.cost} XP`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400">No advancement history yet.</p>
              )}

              {/* Self-Nerfs */}
              {character.selfNerfs && character.selfNerfs.length > 0 && (
                <div className="mt-5">
                  <h4 className="font-bold text-orange-400 mb-2">Self-Nerf History</h4>
                  <div className="space-y-2">
                    {character.selfNerfs.map((nerf, index) => (
                      <div key={index} className="p-3 bg-orange-900 bg-opacity-30 rounded">
                        <div className="font-medium capitalize">{nerf.type}: {nerf.name}</div>
                        <div className="text-sm text-gray-400">{nerf.description}</div>
                        {nerf.gameEffect && (
                          <div className="text-sm text-orange-300">Effect: {nerf.gameEffect}</div>
                        )}
                        <div className="text-xs text-gray-500 mt-1">
                          Added: {new Date(nerf.dateAdded).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'power-index' && (
            <div className={`${themeClasses.card} p-3`}>
              <PowerIndex embedded={true} />
            </div>
          )}

          {activeTab === 'lore' && (
            <div className="space-y-4">
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Available Lore</h3>
                <div className="mb-3 p-2 bg-amber-900/30 border border-amber-600 rounded text-amber-200 text-sm">
                  <strong>Note:</strong> Lore can only be purchased during character creation. Existing characters cannot purchase new lore after creation.
                </div>
                
                {/* Lore Search Bar */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search lore by name, description, or category..."
                      value={loreSearchQuery}
                      onChange={(e) => handleLoreSearch(e.target.value)}
                      className={`${themeClasses.input} pl-10`}
                    />
                  </div>
                  {loreSearchQuery && loreSearchResults.length > 0 && (
                    <div className="text-sm text-gray-400 mt-1">
                      Found {loreSearchResults.length} result{loreSearchResults.length !== 1 ? 's' : ''} for "{loreSearchQuery}"
                    </div>
                  )}
                </div>
                
                {/* Current Lore */}
                {(() => {
                  // Defensive programming: handle both array and object formats
                  const loresArray = Array.isArray(character.lores) ? character.lores : 
                    character.lores ? Object.keys(character.lores).map(loreId => ({ lore_id: loreId })) : [];
                  
                  return loresArray.length > 0 && (
                    <div className="mb-5">
                      <h4 className="text-lg font-bold mb-2 text-green-400">Current Lore</h4>
                      <div className="grid gap-2">
                        {loresArray.map((lore, index) => {
                          const loreData = gameData.lores.find(l => l.lore_id === lore.lore_id);
                          if (!loreData) return null;
                        
                        const canRemove = canReduce(character, 'lore', lore.lore_id);
                        const refund = canRemove ? calculateReductionRefund(character, 'lore', lore.lore_id) : 0;
                        
                        return (
                          <div key={index} className={`${themeClasses.card} p-3 border border-green-500`}>
                            <div className="flex justify-between items-start">
                              <div>
                                <h5 className="font-bold text-green-400">{loreData.lore_name}</h5>
                                <p className="text-sm text-gray-400">{loreData.description}</p>
                                <p className="text-xs text-blue-400 mt-1">
                                  {loreData.category} • Cost Type: {loreData.cost_type}
                                </p>
                              </div>
                              <div className="flex items-center space-x-2">
                                <span className="text-green-400 font-bold">{calculateXPCost(character, 'lore', loreData.lore_id)} XP</span>
                                {canRemove && (
                                  <button
                                    onClick={async () => {
                                      if (window.confirm(`Remove ${loreData.lore_name}? You will gain ${refund} XP.`)) {
                                        const updatedCharacter = reduceCharacter(character, {
                                          type: 'lore',
                                          itemId: lore.lore_id
                                        });
                                        await updateCurrentCharacter(updatedCharacter);
                                      }
                                    }}
                                    className="text-red-400 hover:text-red-300 p-1"
                                    title={`Remove (refund ${refund} XP)`}
                                  >
                                    <Minus className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  );
                })()}

                {/* Available Lore for Purchase */}
                <div>
                  <h4 className="text-lg font-bold mb-2">Available for Purchase</h4>
                  <div className="grid gap-2 max-h-96 overflow-y-auto">
                    {(loreSearchQuery.trim() ? loreSearchResults : getAvailableLores(character, true)).map((lore) => {
                      // Normalize lore properties to handle both data structures
                      const loreId = lore.lore_id || lore.id;
                      const loreName = lore.lore_name || lore.name;
                      const loreCategory = lore.category;
                      const loreDescription = lore.description;
                      const loreCostType = lore.cost_type || lore.costType;
                      
                      const cost = calculateXPCost(character, 'lore', loreId);
                      const unspentXP = character.totalXP;
                      const canAfford = unspentXP >= cost;
                      // Defensive programming: ensure lores is an array
                      const loresArray = Array.isArray(character.lores) ? character.lores : 
                        character.lores ? Object.keys(character.lores).map(loreId => ({ lore_id: loreId })) : [];
                      const alreadyHas = loresArray.some(l => l.lore_id === loreId);
                      
                      if (alreadyHas) return null;
                      
                      const getBorderColor = (category) => {
                        switch(category) {
                          case 'common': return 'border-green-500';
                          case 'uncommon': return 'border-blue-500';
                          case 'rare': return 'border-purple-500';
                          case 'faction': return 'border-yellow-500';
                          default: return 'border-gray-500';
                        }
                      };
                      
                      const getTextColor = (category) => {
                        switch(category) {
                          case 'common': return 'text-green-400';
                          case 'uncommon': return 'text-blue-400';
                          case 'rare': return 'text-purple-400';
                          case 'faction': return 'text-yellow-400';
                          default: return 'text-gray-400';
                        }
                      };
                      
                      return (
                        <div key={loreId} className={`${themeClasses.card} p-3 border ${getBorderColor(loreCategory)} ${!canAfford ? 'opacity-50' : ''}`}>
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h5 className={`font-bold ${getTextColor(loreCategory)}`}>{loreName}</h5>
                              <p className="text-sm text-gray-400 mt-1">{loreDescription}</p>
                              <p className="text-xs text-blue-400 mt-2">
                                Category: {loreCategory} • Cost Type: {loreCostType}
                              </p>
                            </div>
                            <div className="flex items-center space-x-2 ml-4">
                              <span className={`font-bold ${getTextColor(loreCategory)}`}>{cost} XP</span>
                              <button
                                onClick={async () => {
                                  if (canAfford) {
                                    const advancement = {
                                      type: 'lore',
                                      itemId: loreId,
                                      cost
                                    };
                                    const updatedCharacter = advanceCharacter(character, advancement);
                                    await updateCurrentCharacter(updatedCharacter);
                                  }
                                }}
                                disabled={!canAfford}
                                className={`p-1 ${canAfford ? 'text-green-400 hover:text-green-300' : 'text-gray-600 cursor-not-allowed'}`}
                                title={canAfford ? `Purchase ${loreName}` : 'Insufficient XP'}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {(loreSearchQuery.trim() ? loreSearchResults : getAvailableLores(character, true)).length === 0 && (
                    <div className="text-center py-8">
                      <Book className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-400">
                        {loreSearchQuery.trim() ? `No lore found matching "${loreSearchQuery}"` : 'No lore available'}
                      </p>
                    </div>
                  )}
                </div>
                
                {/* Lore Guidelines */}
                <div className="mt-5 p-3 bg-gray-700 bg-opacity-50 rounded-lg">
                  <h4 className="text-lg font-bold mb-2">Lore Guidelines</h4>
                  <ul className="space-y-2 text-sm text-gray-300">
                    <li>• <strong>Faction (6 XP):</strong> General knowledge about major supernatural types</li>
                    <li>• <strong>Common (3 XP):</strong> Basic knowledge that most members would know</li>
                    <li>• <strong>Uncommon (6 XP):</strong> Specialized knowledge requiring deeper involvement</li>
                    <li>• <strong>Rare (9 XP):</strong> Secret knowledge that few possess</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-4">
              <div className={`${themeClasses.card} p-5`}>
                <h3 className="text-xl font-bold mb-3">Character Traits</h3>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const trait = getCharacterTrait(character);
                    const isUnliving = trait === 'Unliving';
                    return (
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${
                        isUnliving
                          ? 'bg-purple-900 bg-opacity-40 border-purple-500 text-purple-300'
                          : 'bg-green-900 bg-opacity-40 border-green-500 text-green-300'
                      }`}>
                        {trait}
                      </span>
                    );
                  })()}
                </div>
                {getCharacterTrait(character) === 'Unliving' && (
                  <p className="text-xs text-gray-400 mt-2">Cannot be healed by Medicine.</p>
                )}
                {(() => {
                  const scorches = getScorchedBy(character);
                  if (!scorches.length) return null;
                  return (
                    <div className="mt-2">
                      <p className="text-xs text-gray-400">
                        <span className="font-semibold text-orange-400">Scorched by:</span> {scorches.join(', ')}
                      </p>
                    </div>
                  );
                })()}
                {character.faction === 'vampire' && (() => {
                  const curse = getClanCurse(character.subfaction);
                  if (!curse) return null;
                  return (
                    <div className="mt-2">
                      <p className="text-xs text-gray-400">
                        <span className="font-semibold text-red-400">Clan Curse:</span> {curse}
                      </p>
                    </div>
                  );
                })()}
              </div>
              <div className={`${themeClasses.card} p-5`}>
                <h3 className="text-xl font-bold mb-2">Character Notes</h3>
                <textarea
                  value={character.notes || ''}
                  onChange={async (e) => {
                    const updated = { ...character, notes: e.target.value, lastModified: new Date().toISOString() };
                    await updateCurrentCharacter(updated);
                  }}
                  className={`${themeClasses.input} h-64 resize-none`}
                  placeholder="Add notes about your character, their goals, relationships, etc..."
                />
              </div>
            </div>
          )}

          {activeTab === 'st-tools' && (
            <div className="space-y-4">
              {!stModeUnlocked ? (
                <div className={`${themeClasses.card} p-6 max-w-sm mx-auto`}>
                  <div className="text-center mb-4">
                    <span className="text-4xl">🔒</span>
                    <h3 className="text-xl font-bold mt-2">ST Tools — Storyteller Only</h3>
                    <p className="text-sm text-gray-400 mt-1">Enter the ST password to access NPC factions and restricted power trees.</p>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="password"
                      value={stPasswordInput}
                      onChange={e => { setStPasswordInput(e.target.value); setStPasswordError(false); }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          const stored = localStorage.getItem('stPassword') || '1234!';
                          if (stPasswordInput === stored) {
                            sessionStorage.setItem('stSessionUnlocked', 'true');
                            setStModeUnlocked(true);
                            localStorage.setItem('stModeUnlocked', 'true');
                            setStPasswordInput('');
                            setStPasswordError(false);
                          } else {
                            setStPasswordError(true);
                          }
                        }
                      }}
                      className={`${themeClasses.input} w-full`}
                      placeholder="ST password"
                    />
                    {stPasswordError && <p className="text-red-400 text-sm">Incorrect password.</p>}
                    <button
                      onClick={() => {
                        const stored = localStorage.getItem('stPassword') || '1234!';
                        if (stPasswordInput === stored) {
                          sessionStorage.setItem('stSessionUnlocked', 'true');
                          setStModeUnlocked(true);
                          localStorage.setItem('stModeUnlocked', 'true');
                          setStPasswordInput('');
                          setStPasswordError(false);
                        } else {
                          setStPasswordError(true);
                        }
                      }}
                      className="w-full px-4 py-2 bg-purple-700 hover:bg-purple-600 text-white rounded font-medium"
                    >Unlock ST Tools</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold flex items-center gap-2">🔓 ST Tools <span className="text-sm font-normal text-purple-400">— Storyteller Mode Active</span></h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { setStModeUnlocked(false); localStorage.removeItem('stModeUnlocked'); }}
                        className="px-3 py-1 text-sm bg-gray-700 hover:bg-gray-600 rounded"
                    >Lock</button>
                    </div>
                  </div>

                  {/* NPC Subfaction Assignment */}
                  {(() => {
                    const stSubfactions = gameData.subfactions.filter(
                      sf => ST_ONLY_SUBFACTIONS.has(sf.subfaction_id) && sf.faction_id === character.faction
                    );
                    if (stSubfactions.length === 0) return null;
                    return (
                      <div className={`${themeClasses.card} p-4`}>
                        <h4 className="font-bold text-purple-300 mb-1">NPC Faction Assignment</h4>
                        <p className="text-xs text-gray-400 mb-3">Assign this character to an ST-only clan/tribe. Overwrites current subfaction and innate trees.</p>
                        <div className="grid md:grid-cols-2 gap-2">
                          {stSubfactions.map(sf => {
                            const isActive = character.subfaction === sf.subfaction_id;
                            return (
                              <button
                                key={sf.subfaction_id}
                                onClick={async () => {
                                  if (isActive) return;
                                  const updated = handleSubfactionChange(character, sf.subfaction_id);
                                  await updateCurrentCharacter(updated);
                                }}
                                className={`p-3 rounded-lg border-2 text-left transition-all ${isActive ? 'border-purple-500 bg-purple-500 bg-opacity-20' : 'border-gray-600 hover:border-purple-500'}`}
                              >
                                <div className="font-bold">{sf.subfaction_name}</div>
                                {sf.innate_trees && (
                                  <div className="text-xs text-gray-400 mt-0.5">Trees: {sf.innate_trees.split('|').join(', ')}</div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* ST-Only Power Trees */}
                  {(() => {
                    const ST_TREE_NOTES = {
                      nephandi: { color: 'red', note: '🩸 Gaining any power causes Permatainted. Level 3 can be taught even if Learned.' },
                      umfalla: { color: 'red', note: '🩸 Gaining any power causes Permatainted. Must take a Derangement after any power gained.' },
                      ogham: { color: 'yellow', note: '⚠️ Gaining any power applies the Lhiannan bloodline weakness.' },
                      mytherceria: { color: 'yellow', note: '⚠️ Cannot be gained through Amaranth or learned — NPC assignment only.' },
                      nagah_gift: { color: 'yellow', note: '⚠️ Cannot be taught or learned — NPC only. Level 3 (Chameleon) is NPC-only.' },
                    };
                    const stTrees = gameData.powerTrees.filter(tree => {
                      if (!ST_ONLY_TREES.has(tree.tree_id)) return false;
                      // Show trees matching the character's faction
                      if (character.faction === 'human' && character.subfaction === 'sorcerer') return tree.faction === 'human';
                      if (character.faction === 'human' && character.subfaction === 'ghoul') return tree.faction === 'vampire';
                      if (character.faction === 'human' && character.subfaction === 'kinfolk') return tree.faction === 'shifter';
                      return tree.faction === character.faction;
                    });
                    if (stTrees.length === 0) return (
                      <div className={`${themeClasses.card} p-4 text-center text-gray-400 text-sm`}>No ST power trees available for this character's faction.</div>
                    );
                    return (
                      <div className={`${themeClasses.card} p-4`}>
                        <h4 className="font-bold text-purple-300 mb-1">ST-Only Power Trees</h4>
                        <p className="text-xs text-gray-400 mb-3">Same XP costs and learning rules apply as regular advancement.</p>
                        <div className="space-y-3">
                          {stTrees.map(tree => {
                            const currentLevels = character.powers?.[tree.tree_id] || {};
                            const allLearned = currentLevels[1] && currentLevels[2] && currentLevels[3];
                            const note = ST_TREE_NOTES[tree.tree_id];
                            return (
                              <div key={tree.tree_id} className={`p-3 rounded-lg border ${note?.color === 'red' ? 'border-red-700 bg-red-900 bg-opacity-20' : note?.color === 'yellow' ? 'border-yellow-700 bg-yellow-900 bg-opacity-10' : themeClasses.card}`}>
                                <div className="font-bold mb-1 flex items-center gap-2">
                                  {tree.tree_name}
                                  {allLearned && <span className="text-xs text-green-400 font-normal">✓ Complete</span>}
                                </div>
                                {note && (
                                  <div className={`text-xs mb-2 ${note.color === 'red' ? 'text-red-400' : 'text-yellow-400'}`}>{note.note}</div>
                                )}
                                <div className="space-y-1">
                                  {[1, 2, 3].map(level => {
                                    const hasLevel = currentLevels[level];
                                    const canLearn = canLearnPower(character, tree.tree_id, level);
                                    const isRedundant = isRedundantPower(character, tree.tree_id, level);
                                    const cost = isRedundant ? 0 : calculateXPCost(character, 'power', tree.tree_id, level);
                                    const canAfford = character.totalXP >= cost;
                                    const powers = tree[`level${level}_powers`]?.split('|') || [];
                                    if (hasLevel) {
                                      return (
                                        <div key={level} className="flex items-start gap-2 p-2 rounded bg-green-500 bg-opacity-10 border border-green-500 border-opacity-40">
                                          <span className="text-green-400 text-xs mt-0.5">✓</span>
                                          <div className="text-xs"><span className="font-medium">Lv{level}:</span> {powers.join(', ')}</div>
                                        </div>
                                      );
                                    }
                                    return (
                                      <div key={level} className={`flex items-start justify-between gap-2 p-2 rounded border ${canLearn && canAfford ? 'border-purple-500 border-opacity-50 bg-purple-500 bg-opacity-5' : 'border-gray-700 opacity-60'}`}>
                                        <div className="text-xs flex-1">
                                          <span className="font-medium text-gray-300">Lv{level}:</span> {powers.join(', ')}
                                          {!canLearn && <div className="text-yellow-500 mt-0.5">{tree.faction === 'shifter' && (character.faction === 'shifter' || character.subfaction === 'kinfolk') ? 'Gift levels must follow the pyramid' : `Must learn level ${level - 1} first`}</div>}
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <span className={`text-xs font-bold ${cost === 0 ? 'text-green-400' : canAfford ? 'text-purple-300' : 'text-red-400'}`}>{cost === 0 ? 'FREE' : `${cost} XP`}</span>
                                          <button
                                            onClick={async () => {
                                              const updated = advanceCharacter(character, { type: 'power', itemId: tree.tree_id, level, cost });
                                              await updateCurrentCharacter(updated);
                                            }}
                                            disabled={!canLearn || !canAfford}
                                            className="text-xs px-2 py-1 bg-purple-700 hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed rounded"
                                          >Assign</button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                </div>
              )}
            </div>
          )}

          {activeTab === 'xp-tracking' && (
            <div className="space-y-6">
              {/* XP Adjustment Form */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">Adjust Experience Points</h3>
                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-4">
                    <div>
                      <label className={themeClasses.label}>Type</label>
                      <select
                        value={xpAdjustment.type}
                        onChange={(e) => setXpAdjustment(prev => ({...prev, type: e.target.value}))}
                        className={themeClasses.input}
                      >
                        <option value="gain">XP Gain</option>
                        <option value="loss">XP Loss</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className={themeClasses.label}>Amount</label>
                      <input
                        type="number"
                        min="0"
                        value={xpAdjustment.amount}
                        onChange={(e) => setXpAdjustment(prev => ({...prev, amount: parseInt(e.target.value) || 0}))}
                        className={themeClasses.input}
                        placeholder="Enter XP amount"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className={themeClasses.label}>Reason</label>
                      <textarea
                        value={xpAdjustment.reason}
                        onChange={(e) => setXpAdjustment(prev => ({...prev, reason: e.target.value}))}
                        className={`${themeClasses.input} h-24 resize-none`}
                        placeholder="Explain the reason for this XP adjustment..."
                      />
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          if (xpAdjustment.amount > 0 && xpAdjustment.reason.trim()) {
                            const adjustment = xpAdjustment.type === 'gain' ? xpAdjustment.amount : -xpAdjustment.amount;
                            const newTotalXP = Math.max(0, character.totalXP + adjustment);
                            
                            const xpEntry = {
                              timestamp: new Date().toISOString(),
                              type: xpAdjustment.type,
                              amount: xpAdjustment.amount,
                              reason: xpAdjustment.reason,
                              previousTotal: character.totalXP,
                              newTotal: newTotalXP
                            };
                            
                            const updated = {
                              ...character,
                              totalXP: newTotalXP,
                              xpHistory: [...(character.xpHistory || []), xpEntry],
                              lastModified: new Date().toISOString()
                            };
                            
                            await updateCurrentCharacter(updated);
                            
                            // Reset form
                            setXpAdjustment({
                              amount: 0,
                              reason: '',
                              type: 'gain'
                            });
                          }
                        }}
                        disabled={!xpAdjustment.amount || !xpAdjustment.reason.trim()}
                        className={`flex-1 px-4 py-2 rounded font-medium ${
                          xpAdjustment.amount > 0 && xpAdjustment.reason.trim()
                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                            : 'bg-gray-700 cursor-not-allowed text-gray-400'
                        }`}
                      >
                        {xpAdjustment.type === 'gain' ? 'Add XP' : 'Remove XP'}
                      </button>
                      
                      {/* Common XP Activities Dropdown */}
                      {xpAdjustment.type === 'gain' && (
                        <div className="relative xp-dropdown">
                          <button
                            onClick={() => setShowXpDropdown(!showXpDropdown)}
                            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                            type="button"
                          >
                            📋
                          </button>
                          
                          {showXpDropdown && (
                            <div className="absolute right-0 top-full mt-1 w-64 bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-10">
                              <div className="p-3">
                                <h4 className="font-bold text-sm mb-2 text-green-400">Common XP Activities</h4>
                                <div className="space-y-2">
                                  {commonXpActivities.map((activity, index) => (
                                    <label key={index} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-700 p-1 rounded">
                                      <input
                                        type="checkbox"
                                        checked={selectedXpActivities.some(sel => sel.name === activity.name)}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedXpActivities(prev => [...prev, activity]);
                                          } else {
                                            setSelectedXpActivities(prev => prev.filter(sel => sel.name !== activity.name));
                                          }
                                        }}
                                        className="text-green-500"
                                      />
                                      <span className="flex-1 text-sm">{activity.name}</span>
                                      <span className="text-xs text-green-400">{activity.xp} XP</span>
                                    </label>
                                  ))}
                                </div>
                                
                                <div className="mt-3 pt-2 border-t border-gray-600">
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-medium">Total Selected:</span>
                                    <span className="text-sm text-green-400">
                                      {selectedXpActivities.reduce((total, activity) => total + activity.xp, 0)} XP
                                    </span>
                                  </div>
                                  
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => {
                                        if (selectedXpActivities.length > 0) {
                                          const totalXp = selectedXpActivities.reduce((total, activity) => total + activity.xp, 0);
                                          const reasonList = selectedXpActivities.map(activity => `${activity.name} (${activity.xp} XP)`).join(', ');
                                          
                                          setXpAdjustment(prev => ({
                                            ...prev,
                                            amount: totalXp,
                                            reason: reasonList
                                          }));
                                          
                                          setSelectedXpActivities([]);
                                          setShowXpDropdown(false);
                                        }
                                      }}
                                      disabled={selectedXpActivities.length === 0}
                                      className={`flex-1 px-2 py-1 rounded text-xs font-medium ${
                                        selectedXpActivities.length > 0
                                          ? 'bg-green-600 hover:bg-green-700 text-white'
                                          : 'bg-gray-700 cursor-not-allowed text-gray-400'
                                      }`}
                                    >
                                      Apply
                                    </button>
                                    
                                    <button
                                      onClick={() => setSelectedXpActivities([])}
                                      className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-xs font-medium"
                                    >
                                      Clear
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Current XP Display */}
                <div className="mt-5 p-3 bg-blue-600 bg-opacity-20 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Current Total XP:</span>
                    <span className="text-2xl font-bold text-blue-400">{character.totalXP}</span>
                  </div>
                  {xpAdjustment.amount > 0 && (
                    <div className="flex justify-between items-center mt-2 text-sm">
                      <span className="text-gray-400">After adjustment:</span>
                      <span className={`font-medium ${
                        xpAdjustment.type === 'gain' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {xpAdjustment.type === 'gain' 
                          ? character.totalXP + xpAdjustment.amount
                          : Math.max(0, character.totalXP - xpAdjustment.amount)
                        }
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* XP History */}
              <div className={`${themeClasses.card} p-3`}>
                <h3 className="text-xl font-bold mb-2">XP History</h3>
                {character.xpHistory && character.xpHistory.length > 0 ? (
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {character.xpHistory
                      .slice()
                      .reverse()
                      .map((entry, index) => (
                      <div key={index} className="p-3 border border-gray-600 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center">
                            <span className={`inline-block w-3 h-3 rounded-full mr-3 ${
                              entry.type === 'gain' ? 'bg-green-500' : entry.type === 'neutral' ? 'bg-gray-500' : 'bg-red-500'
                            }`} />
                            <span className="font-medium">
                              {entry.type === 'gain' ? '+' : entry.type === 'neutral' ? '' : '-'}{entry.amount} XP
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-gray-400">
                              {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString()}
                            </div>
                            <div className="text-sm">
                              <span className="text-gray-400">{entry.previousTotal} → </span>
                              <span className="font-medium">{entry.newTotal}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-sm text-gray-300">
                          <span className="font-medium">Reason:</span> {entry.reason}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-400 mb-2">No XP adjustments recorded</div>
                    <div className="text-gray-500 text-sm">
                      Use the form above to track XP gains and losses
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'faction-change' && (
            <div className="space-y-5">
              {/* Faction Change Header */}
              <div className={`${themeClasses.card} p-5`}>
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-3 text-purple-400">🔄 Supernatural Transformation</h2>
                  <p className="text-lg text-gray-300 mb-4">
                    Transform your character into a different supernatural type through major story events
                  </p>
                  <div className="text-sm text-gray-400">
                    Represents Embrace, First Change, Death & Return, Supernatural Claiming, or Possession
                  </div>
                </div>
              </div>

              {/* Available Faction Changes */}
              {getValidFactionChanges(character).length > 0 ? (
                <div className={`${themeClasses.card} p-5`}>
                  <h3 className="text-2xl font-bold mb-4 text-purple-300">Available Transformations</h3>
                  
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {getValidFactionChanges(character).map(change => (
                      <button
                        key={change.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleFactionChangeClick(change);
                        }}
                        className="p-4 rounded-lg border-2 border-purple-500 bg-purple-500 bg-opacity-10 hover:bg-purple-500 hover:bg-opacity-20 transition-all text-left hover:scale-105 hover:shadow-lg active:scale-95 active:bg-purple-600 active:bg-opacity-30"
                      >
                        <h4 className="font-bold text-xl text-purple-300 mb-2">{change.name}</h4>
                        <p className="text-gray-300 text-sm leading-relaxed">{change.description}</p>
                        <div className="mt-2 text-xs text-purple-400">Click to transform</div>
                      </button>
                    ))}
                  </div>
                  
                  <div className="mt-6 p-4 bg-yellow-600 bg-opacity-20 rounded-lg border border-yellow-500">
                    <h4 className="font-bold mb-2 text-yellow-300">⚠️ Important Information</h4>
                    <ul className="space-y-1 text-sm text-yellow-200">
                      <li>• Faction changes are permanent and cannot be undone</li>
                      <li>• Your current energy amount is preserved (up to new faction maximum)</li>
                      <li>• You gain new faction fundamental powers and abilities</li>
                      <li>• Some original abilities may be modified or lost</li>
                      <li>• Original faction information is recorded in character history</li>
                      <li>• Consider the story implications for your character</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className={`${themeClasses.card} p-5 text-center`}>
                  <div className="text-gray-400 text-xl mb-3">No Faction Changes Available</div>
                  <div className="text-gray-500">
                    {character.faction === 'wraith' 
                      ? 'Wraiths have already undergone their final transformation and cannot change factions further.'
                      : 'Your character does not have any valid supernatural transformation options at this time.'
                    }
                  </div>
                </div>
              )}

              {/* Free Faction Change Powers Assignment */}
              {character.tempFactionChangePowers > 0 && (
                <div className={`${themeClasses.card} p-5`}>
                  <h3 className="text-2xl font-bold mb-4 text-green-400">
                    🎁 Free Transformation Powers ({character.tempFactionChangePowers} remaining)
                  </h3>
                  <p className="text-gray-300 mb-4">
                    You have {character.tempFactionChangePowers} free power dots to assign from your new faction's innate abilities.
                    These represent the supernatural gifts gained from your transformation.
                  </p>
                  
                  <div className="space-y-4">
                    {character.innateTreeIds.map(treeId => {
                      const tree = gameData.powerTrees.find(t => t.tree_id === treeId);
                      if (!tree) return null;
                      
                      return (
                        <div key={treeId} className="border-2 border-green-500 rounded-lg p-4 bg-green-500 bg-opacity-5">
                          <h4 className="font-bold text-xl capitalize mb-3 text-green-300">
                            {formatDisplayText(tree.tree_name)}
                          </h4>
                          
                          <div className="space-y-3">
                            {[1, 2, 3].map(level => {
                              const hasLevel = character.powers[treeId]?.[level];
                              const powers = tree[`level${level}_powers`]?.split('|') || [];
                              
                              return (
                                <div key={level} className={`p-3 rounded-lg border ${
                                  hasLevel 
                                    ? 'border-green-400 bg-green-400 bg-opacity-20' 
                                    : 'border-gray-600 bg-gray-800 bg-opacity-30'
                                }`}>
                                  <div className="flex justify-between items-center">
                                    <div className="flex-1">
                                      <div className="flex items-center mb-2">
                                        <span className="font-bold text-lg">Level {level}</span>
                                        {hasLevel && (
                                          <span className="ml-2 px-2 py-1 bg-green-500 text-white text-xs rounded-full">
                                            ✓ Acquired
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-gray-300">{powers.join(', ')}</div>
                                    </div>
                                    {!hasLevel && character.tempFactionChangePowers > 0 && (
                                      <button
                                        onClick={async () => {
                                          const updated = {
                                            ...character,
                                            powers: {
                                              ...character.powers,
                                              [treeId]: {
                                                ...character.powers[treeId],
                                                [level]: true
                                              }
                                            },
                                            tempFactionChangePowers: character.tempFactionChangePowers - 1
                                          };
                                          
                                          await updateCurrentCharacter(updated);
                                        }}
                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                                      >
                                        Select (FREE)
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {character.tempFactionChangePowers > 0 && (
                    <div className="mt-4 p-3 bg-blue-600 bg-opacity-20 rounded-lg">
                      <p className="text-blue-300 text-sm">
                        💡 <strong>Tip:</strong> These free powers represent your character's natural adaptation to their new supernatural nature. 
                        Choose wisely as they cannot be changed later!
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Character History - Show if faction change occurred */}
              {character.originalFaction && (
                <div className={`${themeClasses.card} p-5`}>
                  <h3 className="text-xl font-bold mb-4 text-orange-400">📜 Transformation History</h3>
                  <div className="p-4 bg-orange-600 bg-opacity-20 rounded-lg border border-orange-500">
                    <div className="text-lg mb-2">
                      <span className="text-gray-300">Originally:</span>
                      <span className="ml-2 font-bold capitalize text-orange-300">
                        {formatDisplayText(character.originalFaction)} 
                        {character.originalSubfaction && ` - ${formatDisplayText(character.originalSubfaction)}`}
                      </span>
                    </div>
                    <div className="text-lg">
                      <span className="text-gray-300">Transformed to:</span>
                      <span className="ml-2 font-bold capitalize text-purple-300">
                        {formatDisplayText(character.faction)} 
                        {character.subfaction && ` - ${formatDisplayText(character.subfaction)}`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'self-nerf' && (
            <div className="space-y-5">
              {/* Self Nerf Header */}
              <div className={`${themeClasses.card} p-5`}>
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-3 text-red-400">⚖️ Character Limitations</h2>
                  <p className="text-lg text-gray-300 mb-4">
                    Track derangements, flaws, mutations, and permanent taints that affect your character
                  </p>
                  <div className="text-sm text-gray-400">
                    Self-imposed limitations, psychological issues, physical alterations, and permanent supernatural conditions
                  </div>
                </div>
              </div>

              {/* Add Self Nerf Form */}
              <div className={`${themeClasses.card} p-5`}>
                <h3 className="text-2xl font-bold mb-4 text-red-300">Add New Limitation</h3>
                <SelfNerfForm
                  character={character}
                  onUpdate={async (updatedCharacter) => {
                    await updateCurrentCharacter(updatedCharacter);
                  }}
                />
              </div>

              {/* Current Self Nerfs */}
              <div className={`${themeClasses.card} p-5`}>
                <h3 className="text-2xl font-bold mb-4 text-red-300">Current Limitations</h3>
                
                {character.selfNerfs && character.selfNerfs.length > 0 ? (
                  <div className="space-y-3">
                    {character.selfNerfs.map((selfNerf, index) => (
                      <div key={index} className="border-2 border-red-500 rounded-lg p-4 bg-red-500 bg-opacity-5">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <span className="px-2 py-1 bg-red-600 text-white text-xs rounded-full mr-3">
                                {selfNerf.category}
                              </span>
                              <h4 className="font-bold text-lg text-red-300">{selfNerf.name}</h4>
                            </div>
                            <p className="text-gray-300 mb-2">{selfNerf.description}</p>
                            {selfNerf.mechanicalEffect && (
                              <div className="p-2 bg-red-900 bg-opacity-30 rounded text-sm">
                                <span className="font-semibold text-red-400">Mechanical Effect: </span>
                                <span className="text-gray-300">{selfNerf.mechanicalEffect}</span>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={async () => {
                              const updated = {
                                ...character,
                                selfNerfs: character.selfNerfs.filter((_, i) => i !== index)
                              };
                              await updateCurrentCharacter(updated);
                            }}
                            className="ml-4 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-400 py-8">
                    <div className="text-xl mb-3">No limitations recorded</div>
                    <div className="text-gray-500">
                      Use the form above to add derangements, flaws, or permanent taints
                    </div>
                  </div>
                )}
              </div>

              {/* Information Panel */}
              <div className={`${themeClasses.card} p-5`}>
                <h3 className="text-xl font-bold mb-4 text-orange-400">📋 About Character Limitations</h3>
                <div className="space-y-4 text-gray-300">
                  <div>
                    <h4 className="font-semibold text-orange-300 mb-2">Derangements</h4>
                    <p className="text-sm mb-3">
                      Serious alterations to your thought pattern brought on by some interaction of supernatural forces. 
                      While some of these traits share names with real world conditions, we acknowledge that these roleplay 
                      requirements do not represent real-world experiences.
                    </p>
                    <div className="grid md:grid-cols-2 gap-2 text-xs">
                      <div><strong>Amnesia:</strong> You have trouble remembering past events.</div>
                      <div><strong>Aphasia:</strong> You are unable to speak coherently.</div>
                      <div><strong>Melancholia:</strong> You are extremely depressed and difficult to motivate.</div>
                      <div><strong>Delusional:</strong> You believe in a reality that simply doesn't exist.</div>
                      <div><strong>Masochism:</strong> You drive others to cause you pain.</div>
                      <div><strong>Megalomania:</strong> You must seek to control things.</div>
                      <div><strong>Multiple Personality Disorder:</strong> You have several distinct personalities, only one of which manifests at any given time.</div>
                      <div><strong>Obsessive Compulsion:</strong> You have a specific order that things must be kept in. If it is out of place, you will replace it.</div>
                      <div><strong>Paranoia:</strong> You consider everything a threat.</div>
                      <div><strong>Regression:</strong> Your mind has reverted to a childlike state to protect itself from the world.</div>
                      <div><strong>Schizophrenia:</strong> You hear voices and follow their instructions.</div>
                      <div><strong>Synesthesia:</strong> You are in a permanent hallucinatory state.</div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-orange-300 mb-2">Flaws</h4>
                    <p className="text-sm mb-3">
                      Flaws are like physical derangements; alterations to your body that are caused by supernatural forces. 
                      Once again, we acknowledge that these roleplay requirements do not represent real-world experiences of 
                      conditions with similar names. You cannot pick a Flaw that will not impact your character (e.g. "No Claws" 
                      on a character without any mechanical access to claws anyways).
                    </p>
                    <div className="grid md:grid-cols-2 gap-2 text-xs">
                      <div><strong>Deranged:</strong> Select a derangement from the list above.</div>
                      <div><strong>Fragile:</strong> All damage is considered aggravated.</div>
                      <div><strong>Hemophilia:</strong> Your Regeneration Rate is always 0.</div>
                      <div><strong>Horns:</strong> You must wear horns.</div>
                      <div><strong>Lame:</strong> You cannot run.</div>
                      <div><strong>Mute:</strong> You cannot speak.</div>
                      <div><strong>No Claws:</strong> You cannot use claws or purchase the Merit Mix Morph.</div>
                      <div><strong>Puny:</strong> Your base maximum Health is 8 instead of 10.</div>
                      <div><strong>Restricted Form (Shifter Only):</strong> You must always wear your War Form mask.</div>
                      <div><strong>Tail:</strong> You must wear a tail.</div>
                      <div><strong>Withered Arm:</strong> You cannot use one arm to hold any items during game (including packets).</div>
                      <div><strong>Weak Musculature (Shifter Only):</strong> You do not get the Augment 1 bonus usually granted through War Form.</div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-orange-300 mb-2">Mutations</h4>
                    <p className="text-sm mb-3">
                      Physical alterations to your body caused by supernatural forces, particularly Bane influence in Fomori. 
                      These manifest as visible or hidden changes that distinguish you from normal humans. Unlike flaws, 
                      mutations are specifically tied to corruption from otherworldly entities.
                    </p>
                    <p className="text-sm text-gray-400 mb-2">
                      Examples: Extra eyes, chitinous shell, acidic blood, additional limbs, tentacles, scales, wings, 
                      bone spurs, oversized organs, or any other physical manifestation of supernatural corruption.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-orange-300 mb-2">Permanent Taints</h4>
                    <p className="text-sm">
                      Lasting supernatural corruption or changes that cannot be easily removed.
                      These represent permanent alterations to your character's essence or nature.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Rank/Gen Tab */}
          {activeTab === 'rank-gen' && (
            <div className="space-y-5">
              {/* Rank/Gen Header */}
              <div className={`${themeClasses.card} p-5`}>
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-3 text-purple-400">👑 Rank & Generation</h2>
                  <p className="text-lg text-gray-300 mb-4">
                    Manage your character's rank (Shifters) or generation (Vampires) and associated status
                  </p>
                  <div className="text-sm text-gray-400">
                    Rank determines standing in shifter society, while generation indicates vampiric potency
                  </div>
                </div>
              </div>

              {/* Rank/Gen Management */}
              <div className={`${themeClasses.card} p-5`}>
                <h3 className="text-2xl font-bold mb-4 text-purple-300">
                  {character.faction === 'shifter' ? 'Shifter Rank' : 
                   character.faction === 'vampire' ? 'Generation' : 'Rank/Status'}
                </h3>
                
                {character.faction === 'shifter' && (
                  <div className="space-y-4">
                    <p className="text-gray-300 mb-4">
                      Select your character's rank in shifter society:
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {(isAnanasi2026(character) ? [...ANANASI_STARTING_RANKS, '5'] : isBastet2026(character) ? [...BASTET_STARTING_RANKS, 'bon_baht'] : isGrondr2026(character) ? [...GRONDR_STARTING_RANKS, '5'] : ['cub', 'cliath', 'fostern', 'adren', 'athro', 'elder']).map(rank => (
                        <button
                          key={rank}
                          onClick={async () => {
                            const updatedCharacter = { ...character, rank };
                            await updateCurrentCharacter(updatedCharacter);
                          }}
                          className={`p-3 rounded-lg border-2 transition-colors text-center capitalize ${
                            character.rank === rank
                              ? 'border-purple-400 bg-purple-400 bg-opacity-20 text-purple-300'
                              : 'border-gray-600 bg-gray-700 bg-opacity-30 text-gray-300 hover:border-purple-500'
                          }`}
                        >
                          <div className="font-semibold">{isAnanasi2026(character) || isGrondr2026(character) ? `Rank ${rank}` : formatDisplayText(rank)}</div>
                          <div className="text-xs text-gray-400 mt-1">
                            {rank === 'cub' && 'Novice'}
                            {rank === 'cliath' && 'Young Adult'}
                            {rank === 'fostern' && 'Full Adult'}
                            {rank === 'adren' && 'Experienced'}
                            {rank === 'athro' && 'Elder'}
                            {rank === 'elder' && 'Ancient'}
                          </div>
                        </button>
                      ))}
                    </div>
                    {isGrondr2026(character) && (
                      <div>
                        <label htmlFor="grondr-character-rank-name" className={themeClasses.label}>Rank name (optional)</label>
                        <input id="grondr-character-rank-name" defaultValue={character.grondrRankName || ''} maxLength={50} className={themeClasses.input}
                          onBlur={async event => {
                            if (event.target.value !== (character.grondrRankName || '')) {
                              await updateCurrentCharacter({ ...character, grondrRankName: event.target.value });
                            }
                          }} />
                      </div>
                    )}
                    {character.rank && (
                      <div className="mt-4 p-4 bg-purple-900 bg-opacity-30 rounded-lg">
                        <h4 className="font-semibold text-purple-300 mb-2">Current Rank: {character.rank}</h4>
                        {!isAnanasi2026(character) && !isBastet2026(character) && !isGrondr2026(character) && <p className="text-sm text-gray-300">
                          {character.rank === 'cub' && 'The youngest and most inexperienced rank. Still learning the ways of the Garou.'}
                          {character.rank === 'cliath' && 'Young adults who have completed their Rite of Passage but lack experience.'}
                          {character.rank === 'fostern' && 'Full adults with proven experience and competence in their duties.'}
                          {character.rank === 'adren' && 'Experienced and respected members who have shown wisdom and leadership.'}
                          {character.rank === 'athro' && 'Elders who have achieved great deeds and command significant respect.'}
                          {character.rank === 'elder' && 'The most ancient and revered, with centuries of wisdom and power.'}
                        </p>}
                      </div>
                    )}
                  </div>
                )}

                {character.faction === 'vampire' && (
                  <div className="space-y-4">
                    <p className="text-gray-300 mb-4">
                      Enter your vampire's generation (distance from Caine):
                    </p>
                    <div className="flex items-center space-x-4">
                      <label className="text-gray-300 font-medium">Generation:</label>
                      <input
                        type="number"
                        min="6"
                        max="13"
                        value={character.generation || ''}
                        onChange={async (e) => {
                          const generation = parseInt(e.target.value);
                          const updatedCharacter = { ...character, generation };
                          await updateCurrentCharacter(updatedCharacter);
                        }}
                        className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:border-purple-400 focus:outline-none"
                        placeholder="13"
                      />
                    </div>
                    
                    {/* Amaranth Count Section */}
                    <div className="mt-6 p-4 bg-red-900 bg-opacity-30 rounded-lg border border-red-600">
                      <h4 className="text-lg font-semibold text-red-300 mb-3">⚠️ Amaranth Count</h4>
                      <p className="text-sm text-gray-300 mb-3">
                        Track the number of times this vampire has committed amaranth (diablerie) - the consumption of another vampire's soul.
                      </p>
                      <div className="flex items-center space-x-4">
                        <label className="text-gray-300 font-medium">Amaranth Count:</label>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={async () => {
                              const amaranthCount = Math.max(0, (character.amaranthCount || 0) - 1);
                              const updatedCharacter = { ...character, amaranthCount };
                              await updateCurrentCharacter(updatedCharacter);
                            }}
                            className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-lg font-bold"
                            disabled={(character.amaranthCount || 0) <= 0}
                          >
                            -
                          </button>
                          <span className="px-3 py-1 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 min-w-[3rem] text-center">
                            {character.amaranthCount || 0}
                          </span>
                          <button
                            onClick={async () => {
                              const amaranthCount = (character.amaranthCount || 0) + 1;
                              const updatedCharacter = { ...character, amaranthCount };
                              await updateCurrentCharacter(updatedCharacter);
                            }}
                            className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-lg font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      {(character.amaranthCount || 0) > 0 && (
                        <div className="mt-3 p-3 bg-red-800 bg-opacity-50 rounded border border-red-500">
                          <p className="text-sm text-red-200">
                            <strong>Warning:</strong> This vampire has committed amaranth {character.amaranthCount} time{character.amaranthCount !== 1 ? 's' : ''}. 
                            Amaranth is considered one of the greatest sins in vampire society and leaves permanent spiritual stains.
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {character.generation && (
                      <div className="mt-4 p-4 bg-purple-900 bg-opacity-30 rounded-lg">
                        <h4 className="font-semibold text-purple-300 mb-2">Generation {character.generation}</h4>
                        <p className="text-sm text-gray-300">
                          {character.generation === 6 && 'Methuselah - Ancient vampire with immense power and influence.'}
                          {character.generation === 7 && 'Methuselah - Ancient vampire with great power and centuries of experience.'}
                          {character.generation === 8 && 'Elder - Old vampire with significant abilities and established status.'}
                          {character.generation === 9 && 'Elder - Experienced vampire with considerable supernatural power.'}
                          {character.generation === 10 && 'Ancilla - Mature vampire with proven abilities and respect.'}
                          {character.generation === 11 && 'Ancilla - Established vampire with developing influence.'}
                          {character.generation === 12 && 'Neonate - Young vampire, recently past fledgling status.'}
                          {character.generation === 13 && 'Neonate - Newly embraced vampire, still learning their nature.'}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {character.faction !== 'shifter' && character.faction !== 'vampire' && (
                  <div className="text-center text-gray-400 py-8">
                    <div className="text-xl mb-3">Rank/Generation not applicable</div>
                    <div className="text-gray-500">
                      This character type does not use the rank or generation system
                    </div>
                  </div>
                )}
              </div>

              {/* Additional Rank Information */}
              {character.faction === 'shifter' && !isAnanasi2026(character) && !isBastet2026(character) && !isGrondr2026(character) && (
                <div className={`${themeClasses.card} p-5`}>
                  <h3 className="text-xl font-bold mb-4 text-orange-400">📋 About Shifter Ranks</h3>
                  <div className="space-y-4 text-gray-300">
                    <p className="text-sm">
                      Shifter society is organized by rank, which represents age, experience, wisdom, and spiritual development. 
                      Each rank comes with different responsibilities and social expectations.
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <h4 className="font-semibold text-purple-300 mb-2">Rank Progression</h4>
                        <div className="space-y-1">
                          <div><strong>Cub:</strong> Children and adolescents</div>
                          <div><strong>Cliath:</strong> Recently completed First Change</div>
                          <div><strong>Fostern:</strong> Proven adults with experience</div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold text-purple-300 mb-2">Higher Ranks</h4>
                        <div className="space-y-1">
                          <div><strong>Adren:</strong> Experienced leaders and teachers</div>
                          <div><strong>Athro:</strong> Respected elders and heroes</div>
                          <div><strong>Elder:</strong> Ancient and revered ancestors</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Additional Generation & Amaranth Information */}
              {character.faction === 'vampire' && (
                <div className={`${themeClasses.card} p-5`}>
                  <h3 className="text-xl font-bold mb-4 text-red-400">🩸 About Generation & Amaranth</h3>
                  <div className="space-y-4 text-gray-300">
                    <div>
                      <h4 className="font-semibold text-purple-300 mb-2">Generation</h4>
                      <p className="text-sm mb-3">
                        A vampire's generation indicates their distance from Caine, the first vampire. Lower generation means closer to the source and greater potential power.
                      </p>
                      <div className="grid md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <h5 className="font-semibold text-orange-300 mb-1">Ancient Generations</h5>
                          <div className="space-y-1">
                            <div><strong>6th-7th Gen:</strong> Methuselahs with vast power</div>
                            <div><strong>8th-9th Gen:</strong> Elders with significant abilities</div>
                          </div>
                        </div>
                        <div>
                          <h5 className="font-semibold text-orange-300 mb-1">Modern Generations</h5>
                          <div className="space-y-1">
                            <div><strong>10th-11th Gen:</strong> Ancillae with established status</div>
                            <div><strong>12th-13th Gen:</strong> Neonates and fledglings</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-600 pt-4">
                      <h4 className="font-semibold text-red-300 mb-2">Amaranth (Diablerie)</h4>
                      <p className="text-sm mb-3">
                        Amaranth is the forbidden practice of consuming another vampire's soul and essence. It is considered one of the greatest sins in Kindred society.
                      </p>
                      <div className="grid md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <h5 className="font-semibold text-red-300 mb-1">Consequences</h5>
                          <div className="space-y-1">
                            <div>• Permanent spiritual stain on the soul</div>
                            <div>• Detectable by Auspex and other powers</div>
                            <div>• Subject to Final Death if discovered</div>
                          </div>
                        </div>
                        <div>
                          <h5 className="font-semibold text-red-300 mb-1">Detection</h5>
                          <div className="space-y-1">
                            <div>• Dark veins visible in vampire's aura</div>
                            <div>• Spiritual taint grows with each act</div>
                            <div>• Memories of victims may surface</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-5">
              {/* Starting grant notice */}
              {(character.checkInCount || 0) === 0 && (
                <div className="p-4 bg-yellow-600 bg-opacity-20 rounded-lg border border-yellow-500">
                  <h4 className="font-bold text-yellow-300 mb-1">Starting Grant</h4>
                  <p className="text-sm text-yellow-200">
                    New characters start with <strong>5 {character.faction === 'wraith' ? 'Oboli' : 'Silvers'}</strong> already allocated.
                    {character.faction === 'wraith' && ' Wraiths receive coin as Oboli (Silvers) and Bits (Coppers).'}
                  </p>
                </div>
              )}

              {/* Coin */}
              <div className={`${themeClasses.card} p-4`}>
                <h3 className="text-xl font-bold mb-1">{character.faction === 'wraith' ? 'Currency' : 'Coin'}</h3>
                <p className="text-xs text-gray-400 mb-4">
                  12 {character.faction === 'wraith' ? 'Bits' : 'Copper'} = 1 {character.faction === 'wraith' ? 'Obulus' : 'Silver'}
                </p>
                <div className="grid grid-cols-2 gap-6 mb-4">
                  {[
                    { key: 'silvers', label: character.faction === 'wraith' ? 'Oboli' : 'Silvers' },
                    { key: 'coppers', label: character.faction === 'wraith' ? 'Bits' : 'Coppers' },
                  ].map(({ key, label }) => (
                    <div key={key} className="text-center">
                      <div className="text-sm text-gray-400 mb-2">{label}</div>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={async () => {
                            const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                            const cur = inv.coin?.[key] || 0;
                            if (cur <= 0) return;
                            await updateCurrentCharacter({ ...character, inventory: { ...inv, coin: { ...inv.coin, [key]: cur - 1 } }, lastModified: new Date().toISOString() });
                          }}
                          className="w-8 h-8 rounded bg-gray-700 hover:bg-gray-600 font-bold"
                        >-</button>
                        <span className="text-2xl font-bold w-12 text-center">{character.inventory?.coin?.[key] || 0}</span>
                        <button
                          onClick={async () => {
                            const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                            await updateCurrentCharacter({ ...character, inventory: { ...inv, coin: { ...inv.coin, [key]: (inv.coin?.[key] || 0) + 1 } }, lastModified: new Date().toISOString() });
                          }}
                          className="w-8 h-8 rounded bg-gray-700 hover:bg-gray-600 font-bold"
                        >+</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={async () => {
                      const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                      if ((inv.coin?.silvers || 0) < 1) { alert(`No ${character.faction === 'wraith' ? 'Oboli' : 'Silvers'} to break`); return; }
                      await updateCurrentCharacter({ ...character, inventory: { ...inv, coin: { silvers: inv.coin.silvers - 1, coppers: (inv.coin?.coppers || 0) + 12 } }, lastModified: new Date().toISOString() });
                    }}
                    className="text-xs px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded"
                  >
                    Break 1 {character.faction === 'wraith' ? 'Obulus' : 'Silver'} → 12 {character.faction === 'wraith' ? 'Bits' : 'Copper'}
                  </button>
                  <button
                    onClick={async () => {
                      const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                      if ((inv.coin?.coppers || 0) < 12) { alert(`Not enough ${character.faction === 'wraith' ? 'Bits' : 'Copper'}`); return; }
                      await updateCurrentCharacter({ ...character, inventory: { ...inv, coin: { silvers: (inv.coin?.silvers || 0) + 1, coppers: inv.coin.coppers - 12 } }, lastModified: new Date().toISOString() });
                    }}
                    className="text-xs px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded"
                  >
                    12 {character.faction === 'wraith' ? 'Bits' : 'Copper'} → 1 {character.faction === 'wraith' ? 'Obulus' : 'Silver'}
                  </button>
                </div>
              </div>

              {/* Items */}
              <div className={`${themeClasses.card} p-4`}>
                <h3 className="text-xl font-bold mb-3">Items &amp; Equipment</h3>
                <div className="space-y-2 mb-3">
                  {(character.inventory?.items || []).length === 0 && (
                    <p className="text-gray-400 text-sm">No items. Add weapons, armor, rituals, or other gear.</p>
                  )}
                  {(character.inventory?.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-700 rounded">
                      <span className="text-sm">{item}</span>
                      <button
                        onClick={async () => {
                          const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                          await updateCurrentCharacter({ ...character, inventory: { ...inv, items: inv.items.filter((_, i) => i !== idx) }, lastModified: new Date().toISOString() });
                        }}
                        className="text-red-400 hover:text-red-300 text-sm px-2 ml-2"
                      >✕</button>
                    </div>
                  ))}
                </div>
                {(() => {
                  let addItemInput = null;
                  const addItem = async () => {
                    if (!addItemInput?.value?.trim()) return;
                    const inv = character.inventory || { coin: { silvers: 0, coppers: 0 }, items: [] };
                    await updateCurrentCharacter({ ...character, inventory: { ...inv, items: [...(inv.items || []), addItemInput.value.trim()] }, lastModified: new Date().toISOString() });
                    addItemInput.value = '';
                  };
                  return (
                    <div className="flex gap-2">
                      <input
                        ref={el => { addItemInput = el; }}
                        type="text"
                        placeholder="Add item (e.g. Light Armor, Silver Dagger)..."
                        className={`${themeClasses.input} flex-1 text-sm`}
                        onKeyDown={e => { if (e.key === 'Enter') addItem(); }}
                      />
                      <button onClick={addItem} className={`${themeClasses.button} text-sm px-4`}>Add</button>
                    </div>
                  );
                })()}
              </div>

              {/* Gear Reference */}
              <div className={`${themeClasses.card} p-4`}>
                <h3 className="text-xl font-bold mb-3">Gear Reference</h3>
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <h4 className="font-semibold text-gray-300 mb-2">Mundane Items</h4>
                    <table className="w-full text-sm">
                      <tbody>
                        {[['Light Armor','8 Copper'],['Medium Armor','1 Silver'],['Heavy Armor','1 Silver, 9 Copper'],['Ranged Weapon','1 Silver'],['Martial Weapon','1 Silver'],['Shield','1 Silver, 6 Copper'],['Silver Dagger','15 Silver'],['Key','2 Copper'],['Lock','1 Silver']].map(([item, cost]) => (
                          <tr key={item} className="border-b border-gray-700">
                            <td className="py-1 pr-3">{item}</td>
                            <td className="py-1 text-yellow-300 whitespace-nowrap">{cost}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-300 mb-2">Supernatural Items</h4>
                    <table className="w-full text-sm">
                      <tbody>
                        {[['Antidote','4 Copper'],['Healing Potion','5 Copper'],['Simple Ritual','1 Silver'],['Complex Ritual','3 Silver'],['Expert Ritual','10 Silver'],['Relic (Generic)','6 Silver'],['Melee – Iron','5 Silver'],['Melee – Silver','15 Silver'],['Melee – Gold','30 Silver'],['Bit (Wraith)','6 Copper'],['Obulus (Wraith)','2 Silver']].map(([item, cost]) => (
                          <tr key={item} className="border-b border-gray-700">
                            <td className="py-1 pr-3">{item}</td>
                            <td className="py-1 text-yellow-300 whitespace-nowrap">{cost}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
          </>)}
        </div>
      </div>
    );
  };

  // Testing Suite component removed

  // Settings
  const renderSettings = () => (
    <div className={`min-h-screen ${themeClasses.base}`}>
      <div className="w-full max-w-4xl mx-auto px-2 py-4 sm:px-4 sm:py-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-5 space-y-3 sm:space-y-0">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold">Settings & Accessibility</h2>
          <button
            onClick={() => {
              setCurrentMode('menu');
              scrollToTop();
            }}
            className={themeClasses.button}
          >
            <X className="w-4 h-4 mr-2" />
            Back to Menu
          </button>
        </div>

        <SettingsComponent 
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          accessibility={accessibility}
          setAccessibility={setAccessibility}
          autoSave={autoSave}
          setAutoSave={setAutoSave}
          lastSaved={lastSaved}
          characters={characters}
          exportCharacter={exportCharacter}
          currentVersion={currentVersion}
          createTestCharacter={createTestCharacter}
        />
      </div>
    </div>
  );
  // Import character
  const importCharacter = useCallback((file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importData = JSON.parse(e.target.result);
        if (importData.character) {
          const character = {
            ...importData.character,
            id: Date.now() + Math.random(),
            imported: new Date().toISOString(),
            lastModified: new Date().toISOString()
          };
          setCharacters(prev => [...prev, character]);
          setCurrentCharacterIndex(characters.length);
          alert('Character imported successfully!');
        }
      } catch (error) {
        alert('Error importing character: ' + error.message);
      }
    };
    reader.readAsText(file);
  }, [characters.length, setCharacters]);

  // Changelog
  const renderChangelog = () => (
    <div className={`min-h-screen ${themeClasses.base}`}>
      <div className="w-full max-w-4xl mx-auto px-2 py-4 sm:px-4 sm:py-6">
        {/* Header */}
        <div className="text-center mb-4 sm:mb-5">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-red-400 mb-2">Shadow Accord Character Builder</h1>
          <h2 className="text-xl sm:text-2xl font-bold mb-2">Changelog</h2>
          <p className="text-base sm:text-lg text-gray-400">Current Version: {currentVersion}</p>
        </div>

        {/* Back Button */}
        <div className="mb-4 sm:mb-5">
          <button
            onClick={() => {
              setCurrentMode('menu');
              scrollToTop();
            }}
            className={`${themeClasses.card} px-4 py-2 hover:shadow-lg transition-all flex items-center gap-2`}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Main Menu
          </button>
        </div>

        {/* Legal Disclaimer */}
        <div className={`${themeClasses.card} p-5 mb-5 border-l-4 border-yellow-500`}>
          <h3 className="text-lg font-bold text-yellow-400 mb-3">⚖️ Legal Disclaimer</h3>
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Shadow Accord Character Builder</strong> is an unofficial, fan-created tool for the Shadow Accord RPG system. 
              This project is not affiliated with, endorsed by, or connected to the creators or publishers of Shadow Accord, 
              World of Darkness, or any related intellectual properties.
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li><strong>Shadow Accord</strong> and related game content are the intellectual property of their respective creators</li>
              <li><strong>World of Darkness</strong> and associated trademarks are owned by Modiphius Entertainment and Paradox Interactive</li>
              <li>This character builder is created and maintained by fans for the fan community</li>
              <li>No copyright infringement is intended - this tool is provided free of charge for personal, non-commercial use only</li>
            </ul>
            <p className="text-xs text-gray-400 mt-3">
              All game mechanics, character data, and rulebook references implemented in this application remain 
              the intellectual property of their original creators. This project serves only as a digital tool 
              to assist players in character creation and management.
            </p>
          </div>
        </div>

        {/* Changelog Entries */}
        <div className="space-y-5">
          {changelog.map((entry, index) => (
            <div key={index} className={`${themeClasses.card} p-5`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-blue-400">Version {entry.version}</h3>
                <span className="text-gray-400">{new Date(entry.date).toLocaleDateString()}</span>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-semibold text-lg">Changes:</h4>
                <ul className="space-y-1">
                  {entry.changes.map((change, changeIndex) => (
                    <li key={changeIndex} className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">•</span>
                      <span>{change}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 pt-5 border-t border-gray-700">
          <p className="text-gray-400">
            Thank you for using Shadow Accord Character Builder!
          </p>
        </div>
      </div>
    </div>
  );

  // Main Render Logic
  const renderCurrentMode = () => {
    switch (currentMode) {
      case 'menu': return renderMainMenu();
      case 'creation': return renderCharacterCreation();
      case 'management': return renderCharacterManagement();
      case 'character': return renderCharacterView();
      case 'power-index': return <PowerIndex onBack={() => setCurrentMode('menu')} />;
      case 'rules': return <RulesViewer onBack={() => setCurrentMode('menu')} themeClasses={themeClasses} />;
      case 'item-wizard': return <MagicItemWizard onBack={() => setCurrentMode('menu')} />;
      case 'item-wizard-classic': return <MagicItemWizardClassic onBack={() => setCurrentMode('menu')} />;
      case 'token-wizard': return <TokenWizard onBack={() => setCurrentMode('menu')} powerTrees={gameData.powerTrees} skills={gameData.skills} />;
      case 'token-wizard-draft': return <TokenWizardDraft onBack={() => setCurrentMode('menu')} powerTrees={gameData.powerTrees} skills={gameData.skills} />;
      case 'npc-creator': return <NPCCreator onBack={() => setCurrentMode('menu')} />;
      case 'settings': return renderSettings();
      case 'changelog': return renderChangelog();
      default: return renderMainMenu();
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen">
      {currentMode === 'menu' && (
        <AuthComponent 
          onAuthChange={async (isAuth) => {
            console.log('Auth changed:', isAuth);
            if (isAuth) {
              try {
                // Immediately refresh characters from cloud after login
                console.log('🔄 Refreshing characters after login...');
                await refreshFromCloud(true); // Force refresh after login
                console.log('✅ Characters refreshed successfully');
                
                // Check if we have local characters to sync
                const localCharacters = characters.filter(c => c && c.id && !String(c.id).startsWith('api_'));
                if (localCharacters.length > 0) {
                  // When user logs in, offer to sync existing characters to cloud
                  const shouldSync = window.confirm(
                    `Found ${localCharacters.length} character(s) saved locally. Would you like to sync them to cloud storage so you can access them on any device?`
                  );
                  if (shouldSync) {
                    try {
                      // Sync characters to cloud
                      for (const char of localCharacters) {
                        await cloudCreateCharacter(char);
                      }
                      alert('Characters successfully synced to cloud storage!');
                      // Refresh again to get the newly synced characters
                      await refreshFromCloud(true); // Force refresh after sync
                    } catch (error) {
                      console.error('Error syncing characters:', error);
                      alert('Some characters may not have synced. They remain saved locally.');
                    }
                  }
                }
              } catch (error) {
                console.error('Error refreshing characters after login:', error);
                // Continue anyway - the user is still logged in
              }
            }
          }}
          onLoginSuccess={async () => {
            // This will be called immediately after successful login/register
            console.log('🔄 Login successful, refreshing characters...');
            await refreshFromCloud(true); // Force refresh after successful login
          }}
        />
      )}
      
      {/* User Status (Optional Cloud Features) - Only on home screen */}
      {currentMode === 'menu' && cloudLoading && (
        <div className="fixed top-20 right-10 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
          💾 Syncing to cloud...
        </div>
      )}
      
      {renderCurrentMode()}
      
      {/* Faction Change Modal - Rendered at root level */}
      {factionChangeModal && selectedFactionChange && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[9999] p-4">
          <div className={`bg-gray-800 border border-gray-600 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto border-4 border-purple-500 shadow-2xl`}>
            <div className="p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-2xl font-bold text-purple-400">
                  🔄 Change to {selectedFactionChange.name}
                </h3>
                <button
                  onClick={() => {
                    setFactionChangeModal(false);
                    setSelectedFactionChange(null);
                  }}
                  className="text-gray-400 hover:text-white text-2xl leading-none"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 bg-purple-600 bg-opacity-20 rounded-lg">
                  <h4 className="font-bold mb-2 text-white">What will happen:</h4>
                  <ul className="space-y-1 text-sm text-gray-300">
                    <li>• Your character becomes {selectedFactionChange.name}</li>
                    <li>• Current energy amount preserved (up to new faction maximum)</li>
                    <li>• Gain new faction's fundamental powers</li>
                    <li>• {selectedFactionChange.description}</li>
                    <li>• Original faction recorded in character history</li>
                  </ul>
                </div>
                
                <div className="p-4 bg-yellow-600 bg-opacity-20 rounded-lg border border-yellow-500">
                  <h4 className="font-bold mb-2 text-yellow-300">⚠️ Important Notes:</h4>
                  <ul className="space-y-1 text-sm text-yellow-200">
                    <li>• This change is permanent and cannot be undone</li>
                    <li>• Some original abilities may be lost</li>
                    <li>• You may need to make additional choices after conversion</li>
                    <li>• Consider the story implications for your character</li>
                  </ul>
                </div>
              </div>
              
              <div className="flex justify-end space-x-4 mt-6">
                <button
                  onClick={() => {
                    setFactionChangeModal(false);
                    setSelectedFactionChange(null);
                  }}
                  className="px-6 py-3 rounded-lg font-medium bg-gray-600 hover:bg-gray-700 text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const character = characters[currentCharacterIndex];
                    
                    // Enhanced confirmation dialog
                    const confirmMessage = `🔄 FACTION TRANSFORMATION CONFIRMATION

Character: ${character.name}
Current Faction: ${formatDisplayText(character.faction)} ${character.subfaction ? `- ${formatDisplayText(character.subfaction)}` : ''}
New Faction: ${selectedFactionChange.name}

This transformation will:
• Change your supernatural type permanently
• Take you through character creation to select new clan/tribe/court and abilities
• Preserve your current energy (up to new maximum)
• ${selectedFactionChange.description}
• Record this change in your character history

⚠️ THIS CANNOT BE UNDONE ⚠️

Are you ready to proceed with the transformation and character creation?`;

                    if (window.confirm(confirmMessage)) {
                      console.log('Faction change confirmed');
                      console.log('Current character:', character);
                      console.log('Selected faction change:', selectedFactionChange);
                      
                      // Store the original character and faction change info
                      setOriginalCharacterForFactionChange(character);
                      
                      // Apply faction change transformation with proper benefits
                      const transformedCharacter = handleFactionChangeTransformation(character, selectedFactionChange.id);
                      
                      // Set up the character for creation mode with proper faction-specific settings
                      const newCharacter = {
                        ...transformedCharacter,
                        // Preserve identity and XP
                        name: character.name,
                        player: character.player,
                        totalXP: character.totalXP,
                        xpSpent: 0, // Reset XP spent so they get all free dots back for faction selection
                        checkInCount: character.checkInCount,
                        // Store original faction info
                        originalFaction: character.faction,
                        originalSubfaction: character.subfaction,
                        // Set new faction (already set by handleFactionChangeTransformation)
                        faction: selectedFactionChange.id,
                        subfaction: transformedCharacter.subfaction || selectedFactionChange.targetSubfaction || '',
                        // Reset some faction-specific properties that need reconfiguration in creation
                        clan: '',
                        tribe: '',
                        court: '',
                        tradition: '',
                        fellowship: '',
                        // Keep innateTreeIds from transformation (important for shifter Homid)
                        // fundamentalPowers already set by transformation
                        // Track creation dots separately from existing powers
                        creationDotsUsed: 0, // Track how many free creation dots have been used
                        // Preserve current energy amount (will be capped to new max)
                        preservedEnergy: character.stats.energy,
                        // Mark as faction change
                        isFactionChange: true,
                        factionChangeId: selectedFactionChange.id
                      };
                      
                      console.log('New character for creation:', newCharacter);
                      
                      // Update the character in the array
                      const newCharacters = [...characters];
                      newCharacters[currentCharacterIndex] = newCharacter;
                      setCharacters(newCharacters);
                      
                      console.log('Setting modes...');
                      
                      // Set the newCharacter state for character creation
                      setNewCharacter(newCharacter);
                      
                      // Close modal and enter faction change creation mode
                      setFactionChangeModal(false);
                      setSelectedFactionChange(null);
                      setFactionChangeCreationMode(true);
                      setCurrentMode('creation');
                      
                      console.log('Faction change setup complete');
                    }
                  }}
                  className="px-8 py-3 rounded-lg font-bold bg-purple-600 hover:bg-purple-700 text-white transition-colors text-lg shadow-lg"
                >
                  🔄 CONFIRM TRANSFORMATION
                </button>
              </div>
            </div>
          </div>
        </div>
          )}
      </div>
    </ErrorBoundary>
  );
  };

export default ShadowAccordComplete;
