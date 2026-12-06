import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export interface UseVoiceInputOptions {
  /** Bei längeren Diktaten (z. B. komplettes Rezept) läuft das Mikrofon weiter, bis du auf Stopp klickst. */
  continuous?: boolean;
  /** Live-Zwischenergebnisse während des Sprechens anzeigen. */
  interimResults?: boolean;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoiceInput(
  onTranscript: (text: string) => void,
  options?: UseVoiceInputOptions,
) {
  const continuous = Boolean(options?.continuous);
  const interimResults = Boolean(options?.interimResults ?? options?.continuous);

  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const callbackRef = useRef(onTranscript);
  callbackRef.current = onTranscript;

  const isSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        'Spracheingabe wird von diesem Browser leider nicht unterstützt (Chrome/Edge empfohlen).',
      );
      return;
    }

    setError(null);
    setInterimTranscript('');
    const recognition = new Ctor();
    recognition.lang = 'de-DE';
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const finalParts: string[] = [];
      const interimParts: string[] = [];

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript?.trim();
        if (!text) continue;
        if (result.isFinal || !interimResults) {
          finalParts.push(text);
        } else {
          interimParts.push(text);
        }
      }

      const combinedFinal = finalParts.join(' ').trim();
      const combinedAll = [...finalParts, ...interimParts].join(' ').trim();

      setInterimTranscript(combinedAll);

      if (combinedFinal) {
        setLastTranscript(combinedFinal);
        callbackRef.current(combinedFinal);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setError('Mikrofonzugriff wurde blockiert. Bitte erlaube das Mikrofon im Browser.');
      } else if (event.error === 'no-speech') {
        setError('Keine Sprache erkannt – bitte kurz und deutlich sprechen.');
      } else if (event.error !== 'aborted') {
        setError(`Spracheingabe-Fehler: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setError('Mikrofon konnte nicht gestartet werden.');
    }
  }, [continuous, interimResults]);

  return {
    isSupported,
    isListening,
    error,
    lastTranscript,
    interimTranscript,
    start,
    stop,
  };
}
