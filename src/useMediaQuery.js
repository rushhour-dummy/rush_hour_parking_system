import { useEffect, useState } from 'react'; // Import the necessary React hooks.

/**
 * @description
 * Custom hook to track whether a CSS media query matches.
 * True while the CSS media query matches
 * 
 * @param {string} query - The CSS media query to evaluate.
 * @returns {boolean} True if the media query matches, false otherwise.
 * @example
 * const isMobile = useMediaQuery('(max-width: 820px)');
 * console.log(isMobile);
 */
export function useMediaQuery(query) {
  const get = () => typeof window !== 'undefined' && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const m = window.matchMedia(query);
    const update = () => setMatches(m.matches);
    update();
    m.addEventListener('change', update);
    return () => m.removeEventListener('change', update);
  }, [query]);
  // Returns the current state of whether the media query matches.
  // This value is updated whenever the media query changes.
  return matches;
}
