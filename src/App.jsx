import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Fuse from "fuse.js";
import "./App.css";
import dictionaryData from "./data/dictionary.json";
import gmCodesData from "./data/gm-codes.json";

// Combine dictionary with G/M codes
const allData = [...dictionaryData, ...gmCodesData];

function App() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sourceLanguage, setSourceLanguage] = useState("jp");
  const [targetLanguage, setTargetLanguage] = useState("vn");
  const [favorites, setFavorites] = useState([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [theme, setTheme] = useState("light");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const searchInputRef = useRef(null);

  // Audio Learning Mode States
  const [audioMode, setAudioMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [audioCategory, setAudioCategory] = useState("All");
  const [audioProgress, setAudioProgress] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const playbackRef = useRef({ shouldStop: false, currentId: 0 });
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);

  // TTS Settings
  const [voiceQuality, setVoiceQuality] = useState("browser"); // 'browser' or 'google'
  const [selectedVoices, setSelectedVoices] = useState({
    jp: null,
    vn: null,
    id: null,
    en: null,
  });

  // Load saved state
  useEffect(() => {
    const savedFavorites = localStorage.getItem("favorites");
    const savedTheme = localStorage.getItem("theme");
    const savedAudioProgress = localStorage.getItem("audioProgress");
    const savedSourceLang = localStorage.getItem("sourceLanguage");
    const savedTargetLang = localStorage.getItem("targetLanguage");

    if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
    if (savedTheme) setTheme(savedTheme);
    if (savedAudioProgress) setAudioProgress(JSON.parse(savedAudioProgress));
    if (savedSourceLang) setSourceLanguage(savedSourceLang);
    if (savedTargetLang) setTargetLanguage(savedTargetLang);
  }, []);

  // Save state changes
  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("audioProgress", JSON.stringify(audioProgress));
  }, [audioProgress]);

  useEffect(() => {
    localStorage.setItem("sourceLanguage", sourceLanguage);
    localStorage.setItem("targetLanguage", targetLanguage);
  }, [sourceLanguage, targetLanguage]);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Auto-adjust search box position based on header height
  useEffect(() => {
    const adjustSearchPosition = () => {
      const header = document.querySelector(".header");
      const audioPlayer = document.querySelector(".audio-player");
      const searchBox = document.querySelector(".search-section-sticky");
      const controls = document.querySelector(".controls");

      if (header && searchBox) {
        const headerHeight = header.offsetHeight;
        const audioHeight = audioPlayer ? audioPlayer.offsetHeight : 0;

        searchBox.style.top = `${headerHeight + audioHeight}px`;

        if (controls) {
          const searchHeight = searchBox.offsetHeight;
          controls.style.marginTop = `${
            headerHeight + audioHeight + searchHeight
          }px`;
        }
      }
    };

    // Adjust on load
    adjustSearchPosition();

    // Adjust when window resizes
    window.addEventListener("resize", adjustSearchPosition);

    // Also adjust when content changes (language change, etc)
    setTimeout(adjustSearchPosition, 100);

    return () => window.removeEventListener("resize", adjustSearchPosition);
  }, [sourceLanguage, targetLanguage, audioMode]); // Re-run when languages change or audio mode changes

  // Keyboard shortcuts for audio player
  useEffect(() => {
    if (!audioMode) return;

    const handleKeyPress = (e) => {
      // Ignore if user is typing in an input field
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.tagName === "SELECT"
      ) {
        return;
      }

      switch (e.key) {
        case " ":
        case "Spacebar":
          e.preventDefault();
          togglePlayPause();
          break;
        case "ArrowRight":
          e.preventDefault();
          nextItem();
          break;
        case "ArrowLeft":
          e.preventDefault();
          previousItem();
          break;
        case "Escape":
          e.preventDefault();
          stopAudioLearning();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [audioMode, isPlaying, currentIndex]);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = ["All", ...new Set(allData.map((item) => item.Category))];
    return cats.sort();
  }, []);

  // Configure Fuse.js for fuzzy search with multiple language support
  const fuse = useMemo(() => {
    return new Fuse(allData, {
      keys: [
        "Japanese",
        "Hiragana",
        "Romaji",
        "Vietnamese",
        "Indonesian",
        "English",
        "Code",
      ],
      threshold: 0.3,
      ignoreLocation: true,
      includeScore: true,
    });
  }, []);

  // Language configurations
  const languages = {
    jp: {
      label: "日本語",
      flag: "🇯🇵",
      name: "Japanese",
      field: "Japanese",
      ttsLang: "ja-JP",
    },
    vn: {
      label: "Tiếng Việt",
      flag: "🇻🇳",
      name: "Vietnamese",
      field: "Vietnamese",
      ttsLang: "vi-VN",
    },
    id: {
      label: "Indonesia",
      flag: "🇮🇩",
      name: "Indonesian",
      field: "Indonesian",
      ttsLang: "id-ID",
    },
    en: {
      label: "English",
      flag: "🇬🇧",
      name: "English",
      field: "English",
      ttsLang: "en-US",
    },
  };

  // Get translation based on selected languages
  const getTranslation = (item, lang) => {
    if (lang === "jp") {
      return {
        main: item.Japanese,
        sub: item.Hiragana ? `${item.Hiragana} (${item.Romaji})` : item.Romaji,
      };
    }
    return {
      main: item[languages[lang].field],
      sub: null,
    };
  };

  // Search suggestions handler
  const handleSearchChange = (value) => {
    setSearchTerm(value);

    if (value.trim().length > 0) {
      const results = fuse.search(value).slice(0, 10);
      setSuggestions(
        results.map((r) => ({
          item: r.item,
          matchedField: getMatchedField(r.item, value),
        }))
      );
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  };

  // Helper to identify which field matched
  const getMatchedField = (item, searchValue) => {
    const searchLower = searchValue.toLowerCase();
    if (item.Japanese?.toLowerCase().includes(searchLower)) return "Japanese";
    if (item.English?.toLowerCase().includes(searchLower)) return "English";
    if (item.Vietnamese?.toLowerCase().includes(searchLower))
      return "Vietnamese";
    if (item.Indonesian?.toLowerCase().includes(searchLower))
      return "Indonesian";
    if (item.Code?.toLowerCase().includes(searchLower)) return "Code";
    return "Japanese";
  };

  // Select suggestion
  const selectSuggestion = (suggestion) => {
    setSearchTerm(
      suggestion.item[suggestion.matchedField] || suggestion.item.Japanese
    );
    setShowSuggestions(false);
  };

  // Filter and search
  const filteredData = useMemo(() => {
    let data = allData;

    // Show favorites only
    if (showFavorites) {
      data = data.filter((item) =>
        favorites.includes(`${item.Japanese || item.Code}-${item.English}`)
      );
    }

    // Filter by category - Use audioCategory when in audio mode
    const activeCategory = audioMode ? audioCategory : selectedCategory;
    if (activeCategory !== "All") {
      data = data.filter((item) => item.Category === activeCategory);
    }

    // Search
    if (searchTerm.trim()) {
      const results = fuse.search(searchTerm);
      const searchedData = results.map((result) => result.item);

      // Apply category filter to search results
      if (selectedCategory !== "All") {
        return searchedData.filter(
          (item) => item.Category === selectedCategory
        );
      }
      return searchedData;
    }

    return data;
  }, [
    searchTerm,
    selectedCategory,
    audioCategory,
    audioMode,
    showFavorites,
    favorites,
    fuse,
  ]);

  // Enhanced TTS with better voice selection
  const speak = useCallback(
    async (text, language = "jp", playbackId) => {
      if ("speechSynthesis" in window) {
        // Check if we should stop before starting
        if (
          playbackRef.current.shouldStop ||
          playbackRef.current.currentId !== playbackId
        ) {
          return false;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = languages[language].ttsLang;
        utterance.rate = playbackSpeed;
        utterance.volume = 1.0;
        utterance.pitch = 1.0;

        // Get available voices and select the best one
        const voices = window.speechSynthesis.getVoices();
        const langCode = languages[language].ttsLang;

        // Try to find a high-quality voice for the language
        let selectedVoice =
          voices.find(
            (voice) => voice.lang === langCode && voice.name.includes("Google")
          ) ||
          voices.find(
            (voice) =>
              voice.lang === langCode && voice.name.includes("Microsoft")
          ) ||
          voices.find((voice) => voice.lang.startsWith(langCode.split("-")[0]));

        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        return new Promise((resolve) => {
          utterance.onend = () => {
            // Check if playback was cancelled during speech
            if (
              playbackRef.current.shouldStop ||
              playbackRef.current.currentId !== playbackId
            ) {
              resolve(false);
            } else {
              resolve(true);
            }
          };
          utterance.onerror = () => {
            console.error("Speech synthesis error");
            resolve(false);
          };

          // Final check before speaking
          if (
            playbackRef.current.shouldStop ||
            playbackRef.current.currentId !== playbackId
          ) {
            resolve(false);
          } else {
            window.speechSynthesis.speak(utterance);
          }
        });
      }
      return false;
    },
    [playbackSpeed]
  );

  // Audio Learning Mode Functions
  const startAudioLearning = () => {
    setAudioMode(true);
    const savedProgress =
      audioProgress[`${sourceLanguage}-${targetLanguage}-${audioCategory}`];
    if (savedProgress) {
      setCurrentIndex(savedProgress);
    } else {
      setCurrentIndex(0);
    }
  };

  const stopAudioLearning = () => {
    setAudioMode(false);
    setIsPlaying(false);
    setIsProcessing(false);
    playbackRef.current.shouldStop = true;
    window.speechSynthesis.cancel();
  };

  const playCurrentItem = async () => {
    // Prevent multiple simultaneous playbacks
    if (isProcessing) {
      return;
    }

    if (currentIndex >= filteredData.length) {
      setIsPlaying(false);
      setIsProcessing(false);
      return;
    }

    const item = filteredData[currentIndex];
    const sourceText = getTranslation(item, sourceLanguage).main;
    const targetText = getTranslation(item, targetLanguage).main;

    if (!sourceText || !targetText) {
      setIsProcessing(false);
      nextItem();
      return;
    }

    setIsProcessing(true);
    setIsPlaying(true);

    // Generate unique playback ID
    const playbackId = ++playbackRef.current.currentId;
    playbackRef.current.shouldStop = false;

    // Play source language
    const sourceSuccess = await speak(sourceText, sourceLanguage, playbackId);

    // Check if playback was cancelled
    if (
      !sourceSuccess ||
      playbackRef.current.shouldStop ||
      playbackRef.current.currentId !== playbackId
    ) {
      setIsProcessing(false);
      return;
    }

    // Pause between languages
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Check again after pause
    if (
      playbackRef.current.shouldStop ||
      playbackRef.current.currentId !== playbackId
    ) {
      setIsProcessing(false);
      return;
    }

    // Play target language
    const targetSuccess = await speak(targetText, targetLanguage, playbackId);

    // Check if playback was cancelled
    if (
      !targetSuccess ||
      playbackRef.current.shouldStop ||
      playbackRef.current.currentId !== playbackId
    ) {
      setIsProcessing(false);
      return;
    }

    // Pause before next item
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Final check
    if (
      playbackRef.current.shouldStop ||
      playbackRef.current.currentId !== playbackId
    ) {
      setIsProcessing(false);
      return;
    }

    // Save progress
    const progressKey = `${sourceLanguage}-${targetLanguage}-${audioCategory}`;
    setAudioProgress((prev) => ({
      ...prev,
      [progressKey]: currentIndex,
    }));

    setIsProcessing(false);

    // Move to next item if still playing (check current state, not stale)
    if (playbackRef.current.shouldStop === false && isPlaying) {
      nextItem();
    }
  };

  const nextItem = () => {
    // Cancel current playback immediately
    playbackRef.current.shouldStop = true;
    window.speechSynthesis.cancel();
    setIsProcessing(false);

    if (currentIndex < filteredData.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCurrentIndex(0); // Loop back to start
    }
  };

  const previousItem = () => {
    // Cancel current playback immediately
    playbackRef.current.shouldStop = true;
    window.speechSynthesis.cancel();
    setIsProcessing(false);

    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else {
      setCurrentIndex(filteredData.length - 1);
    }
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      // Pause: Stop everything immediately
      setIsPlaying(false);
      playbackRef.current.shouldStop = true;
      window.speechSynthesis.cancel();
      setIsProcessing(false);
    } else {
      // Play: Start playback
      setIsPlaying(true);
      playbackRef.current.shouldStop = false;
    }
  };

  // Play audio when isPlaying or currentIndex changes
  useEffect(() => {
    if (isPlaying && audioMode) {
      playCurrentItem();
    }
  }, [isPlaying, currentIndex, audioMode]);

  // Toggle favorite
  const toggleFavorite = (item) => {
    const key = `${item.Japanese || item.Code}-${item.English}`;
    if (favorites.includes(key)) {
      setFavorites(favorites.filter((f) => f !== key));
    } else {
      setFavorites([...favorites, key]);
    }
  };

  const isFavorite = (item) => {
    return favorites.includes(`${item.Japanese || item.Code}-${item.English}`);
  };

  // Language selector component
  const LanguageSelector = () => (
    <div className="language-selector">
      <div className="language-group">
        <span className="language-label">From:</span>
        <div className="language-buttons">
          {Object.entries(languages).map(([code, lang]) => (
            <button
              key={code}
              className={`lang-btn ${sourceLanguage === code ? "active" : ""}`}
              onClick={() => {
                if (code !== targetLanguage) {
                  setSourceLanguage(code);
                }
              }}
              disabled={code === targetLanguage}
            >
              {lang.flag} {lang.label}
            </button>
          ))}
        </div>
      </div>
      <div
        className="swap-languages-btn"
        onClick={() => {
          const temp = sourceLanguage;
          setSourceLanguage(targetLanguage);
          setTargetLanguage(temp);
        }}
      >
        ⇄
      </div>
      <div className="language-group">
        <span className="language-label">To:</span>
        <div className="language-buttons">
          {Object.entries(languages).map(([code, lang]) => (
            <button
              key={code}
              className={`lang-btn ${targetLanguage === code ? "active" : ""}`}
              onClick={() => {
                if (code !== sourceLanguage) {
                  setTargetLanguage(code);
                }
              }}
              disabled={code === sourceLanguage}
            >
              {lang.flag} {lang.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // Audio Player Component - Nuclear fix for mobile
  const AudioPlayer = () => {
    // Prevent any re-render animations on mobile
    useEffect(() => {
      if (window.innerWidth <= 768) {
        const audioElement = document.querySelector(".audio-player");
        if (audioElement) {
          // Force immediate display without any transitions
          audioElement.style.animation = "none";
          audioElement.style.transition = "none";
          audioElement.style.transform = "none";

          // Force browser to skip animations
          audioElement.offsetHeight; // Trigger reflow

          // Lock the element in place
          audioElement.style.position = "fixed";
          audioElement.style.willChange = "auto";
        }
      }
    }, [audioCategory, playbackSpeed, currentIndex]);

    return (
      <div className="audio-player" data-no-animate="true">
        <div className="container">
          <div className="audio-player-content">
            <div className="audio-controls">
              <button
                onClick={previousItem}
                className="audio-btn"
                disabled={isProcessing && !isPlaying}
                title="Previous (←)"
              >
                ⏮️
              </button>
              <button
                onClick={togglePlayPause}
                className={`audio-btn play-btn ${
                  isProcessing ? "processing" : ""
                }`}
                title={isPlaying ? "Pause (Space)" : "Play (Space)"}
              >
                {isProcessing ? "⏳" : isPlaying ? "⏸️" : "▶️"}
              </button>
              <button
                onClick={nextItem}
                className="audio-btn"
                disabled={isProcessing && !isPlaying}
                title="Next (→)"
              >
                ⏭️
              </button>
            </div>

            <div className="audio-info">
              <span className="current-track">
                {currentIndex + 1} / {filteredData.length}
              </span>
              <span className="current-languages">
                {languages[sourceLanguage].flag} →{" "}
                {languages[targetLanguage].flag}
              </span>
              {isProcessing && (
                <span className="processing-indicator" title="Speaking...">
                  🔊
                </span>
              )}
            </div>

            <div className="audio-settings">
              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                className="speed-selector"
              >
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1">1x</option>
                <option value="1.25">1.25x</option>
              </select>

              <select
                value={audioCategory}
                onChange={(e) => {
                  setAudioCategory(e.target.value);
                  setCurrentIndex(0); // Reset to first item, no scroll
                }}
                className="category-selector-audio"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={stopAudioLearning}
              className="close-audio-btn"
              title="Close (Esc)"
            >
              ✕
            </button>
          </div>

          {/* Keyboard shortcuts hint - Desktop only */}
          <div className="keyboard-shortcuts-hint">
            ⌨️ Space: Play/Pause | ← →: Navigate | Esc: Close
          </div>

          {/* Current Playing Item Indicator */}
          {filteredData[currentIndex] && (
            <div className="audio-current-item">
              <span className="playing-indicator">▶️ Now playing:</span>
              <span className="playing-text">
                {filteredData[currentIndex].Japanese ||
                  filteredData[currentIndex].Code}
              </span>
              <span className="playing-translation">
                {filteredData[currentIndex][languages[targetLanguage].field]}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Language Modal Component
  const LanguageModal = () => (
    <div className={`language-modal ${showLangModal ? "open" : ""}`}>
      <div className="language-modal-content">
        <h3>Select Languages</h3>

        <div className="lang-select-group">
          <label>From:</label>
          <div className="lang-options">
            {Object.entries(languages).map(([code, lang]) => (
              <button
                key={code}
                className={`lang-option ${
                  sourceLanguage === code ? "active" : ""
                }`}
                onClick={() => {
                  if (code !== targetLanguage) {
                    setSourceLanguage(code);
                  }
                }}
                disabled={code === targetLanguage}
              >
                {lang.flag} {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lang-select-group">
          <label>To:</label>
          <div className="lang-options">
            {Object.entries(languages).map(([code, lang]) => (
              <button
                key={code}
                className={`lang-option ${
                  targetLanguage === code ? "active" : ""
                }`}
                onClick={() => {
                  if (code !== sourceLanguage) {
                    setTargetLanguage(code);
                  }
                }}
                disabled={code === sourceLanguage}
              >
                {lang.flag} {lang.label}
              </button>
            ))}
          </div>
        </div>

        <button className="modal-close" onClick={() => setShowLangModal(false)}>
          Done ✓
        </button>
      </div>
      <div className="modal-backdrop" onClick={() => setShowLangModal(false)} />
    </div>
  );

  return (
    <div className={`app ${audioMode ? "audio-active" : ""}`}>
      {/* Header */}
      <header className="header">
        <div className="container">
          <div className="header-content">
            <h1>🏭 三友精機株式会社-現場用辞書</h1>
            <div className="header-actions">
              <button
                className="icon-btn"
                onClick={startAudioLearning}
                title="Audio Learning Mode"
              >
                🎧
              </button>
              <button
                className="icon-btn"
                onClick={() => setShowFavorites(!showFavorites)}
                title={showFavorites ? "Show All" : "Show Favorites"}
              >
                {showFavorites ? "📖" : "⭐"}
              </button>
              <button
                className="icon-btn"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                title="Toggle Theme"
              >
                {theme === "light" ? "🌙" : "☀️"}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Audio Learning Mode */}
      {audioMode && <AudioPlayer />}

      {/* Search - Separate Sticky Section */}
      <div className="search-section-sticky">
        <div className="container">
          {/* Search with autocomplete */}
          <div className="search-container">
            <div className="search-box">
              <span className="search-icon">🔍</span>
              <input
                ref={searchInputRef}
                type="text"
                className="input search-input"
                placeholder={`Search in ${languages[sourceLanguage].name} or ${languages[targetLanguage].name}...`}
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => searchTerm && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              />
              {searchTerm && (
                <button
                  className="clear-btn"
                  onClick={() => {
                    setSearchTerm("");
                    setShowSuggestions(false);
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Search Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="suggestions-dropdown">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className="suggestion-item"
                    onClick={() => selectSuggestion(suggestion)}
                  >
                    <span className="suggestion-main">
                      {suggestion.item.Japanese ||
                        suggestion.item.Code ||
                        suggestion.item.English}
                    </span>
                    <span className="suggestion-translation">
                      {suggestion.item[languages[targetLanguage].field]}
                    </span>
                    <span className="suggestion-category">
                      {suggestion.item.Category.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="controls">
        <div className="container">
          {/* Language Selector */}
          <LanguageSelector />

          {/* Results Count */}
          <div className="results-count">
            {showFavorites
              ? `${filteredData.length} favorites`
              : `${filteredData.length} results`}
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="category-filter">
        {/* Desktop: Normal Select */}
        <select
          className="input"
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setTimeout(() => {
              window.scrollTo({
                top: 0,
                behavior: "smooth",
              });
            }, 100);
          }}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat.replace(/_/g, " ")}
            </option>
          ))}
        </select>

        {/* Mobile: Badge Button */}
        <button
          className="category-badge"
          onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
        >
          <span className="category-badge-icon">📂</span>
          {selectedCategory.replace(/_/g, " ")}
        </button>

        {/* Mobile: Dropdown Menu */}
        <div
          className={`category-dropdown ${showCategoryDropdown ? "open" : ""}`}
        >
          {categories.map((cat) => (
            <div
              key={cat}
              className={`category-option ${
                selectedCategory === cat ? "selected" : ""
              }`}
              onClick={() => {
                setSelectedCategory(cat);
                setShowCategoryDropdown(false);
                setTimeout(() => {
                  window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                }, 100);
              }}
            >
              {cat.replace(/_/g, " ")}
            </div>
          ))}
        </div>
      </div>

      {/* Dictionary List */}
      <main className="main">
        <div className="container">
          {filteredData.length === 0 ? (
            <div className="no-results">
              <p>😢 No results found</p>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("All");
                  setShowFavorites(false);
                }}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="dictionary-list">
              {filteredData.map((item, index) => {
                const isGMCode =
                  item.Type === "G-Code" || item.Type === "M-Code";

                return (
                  <div
                    key={index}
                    className={`dictionary-card fade-in ${
                      isGMCode ? "gm-code-card" : ""
                    }`}
                  >
                    <div className="card-header">
                      <div className="category-badge">
                        {isGMCode
                          ? item.Type
                          : item.Category.replace(/_/g, " ")}
                      </div>
                      <button
                        className="favorite-btn"
                        onClick={() => toggleFavorite(item)}
                        title={
                          isFavorite(item)
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                      >
                        {isFavorite(item) ? "⭐" : "☆"}
                      </button>
                    </div>

                    <div className="card-body">
                      <div className="source-section">
                        <div className="source-main">
                          <span className="source-text">
                            {isGMCode
                              ? item.Code
                              : getTranslation(item, sourceLanguage).main}
                          </span>
                          <button
                            className="speaker-btn"
                            onClick={() =>
                              speak(
                                isGMCode
                                  ? item.Code
                                  : getTranslation(item, sourceLanguage).main,
                                sourceLanguage
                              )
                            }
                            title="Pronounce"
                          >
                            🔊
                          </button>
                        </div>
                        {getTranslation(item, sourceLanguage).sub && (
                          <div className="source-sub">
                            {getTranslation(item, sourceLanguage).sub}
                          </div>
                        )}
                      </div>

                      <div className="translation-section">
                        <div className="translation-main">
                          {getTranslation(item, targetLanguage).main}
                        </div>
                        {(item.Notes || item.Description) && (
                          <div className="notes">
                            💡 {item.Notes || item.Description}
                          </div>
                        )}
                      </div>

                      {/* Show all translations */}
                      <details className="all-translations">
                        <summary>Show all languages</summary>
                        <div className="translations-grid">
                          {isGMCode ? (
                            <>
                              <div>
                                📝 <strong>Code:</strong> {item.Code}
                              </div>
                              <div>
                                🇯🇵 <strong>Japanese:</strong> {item.Japanese}
                              </div>
                              <div>
                                🇻🇳 <strong>Vietnamese:</strong>{" "}
                                {item.Vietnamese}
                              </div>
                              <div>
                                🇮🇩 <strong>Indonesian:</strong>{" "}
                                {item.Indonesian}
                              </div>
                              <div>
                                🇬🇧 <strong>English:</strong> {item.English}
                              </div>
                              <div className="gm-explanation">
                                <strong>Explanation:</strong> {item.Description}
                              </div>
                            </>
                          ) : (
                            <>
                              <div>
                                🇯🇵 <strong>Japanese:</strong> {item.Japanese} (
                                {item.Romaji})
                              </div>
                              <div>
                                🇻🇳 <strong>Vietnamese:</strong>{" "}
                                {item.Vietnamese}
                              </div>
                              <div>
                                🇮🇩 <strong>Indonesian:</strong>{" "}
                                {item.Indonesian}
                              </div>
                              <div>
                                🇬🇧 <strong>English:</strong> {item.English}
                              </div>
                            </>
                          )}
                        </div>
                      </details>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      {/* Mobile Floating Controls */}

      <button
        className="floating-lang-swap"
        onClick={() => setShowLangModal(true)}
      >
        {languages[sourceLanguage].flag} → {languages[targetLanguage].flag}
      </button>

      {/* Language Selection Modal */}
      <LanguageModal />

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>Made for factory workers 🔧 </p>
          <p className="install-hint">
            💡 Install this app: Tap browser menu → "Add to Home Screen"
          </p>
          <p>〒370-2111　群馬県高崎市吉井町小串305-1</p>
          <p>TEL：027-387-9234　FAX：027-387-9235</p>
          <p className="copyright">
            © {new Date().getFullYear()} ロン | All rights reserved
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
