export const firstName = (name) => name?.trim().split(/\s+/)[0] || 'there';

/** The first name, or the whole name when someone else in `people` has the same first name. */
export function shortName(person, people = []) {
  const first = firstName(person?.name);
  const clash = people.some(
    (p) => p.id !== person.id && firstName(p.name).toLowerCase() === first.toLowerCase(),
  );
  return clash ? person.name.trim() : first;
}
