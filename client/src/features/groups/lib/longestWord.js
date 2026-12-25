/** Letters in the longest word of a name. The banner makes its title smaller so this word fits. */
export const longestWord = (name) => Math.max(...name.split(/\s+/).map((w) => w.length));
