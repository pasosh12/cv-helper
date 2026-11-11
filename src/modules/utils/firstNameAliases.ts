import { normalizeString } from "./normalizeString";

// First names that refer to the same name: short/diminutive forms ("Vlad",
// "Dima", "Sasha") and the different transliterations of the full one
// ("Dmitry" / "Dzmitry", "Evgeny" / "Yauheni"). A name can sit in several
// groups (e.g. "Sasha" is both Alexander and Alexandra).
const FIRST_NAME_GROUPS: string[][] = [
  ["vlad", "vladik", "vladislav", "vladyslav", "uladzislau"],
  ["vova", "volodya", "vladimir", "uladzimir", "volodymyr"],
  ["sasha", "sanya", "alex", "alexander", "alexandr", "aliaksandr", "aleksandr", "oleksandr"],
  ["sasha", "alex", "alexandra", "aliaksandra", "aleksandra"],
  ["lesha", "alyosha", "alexey", "alexei", "aleksei", "aliaksei"],
  ["dima", "dmitry", "dmitriy", "dmitri", "dzmitry", "dymitr"],
  ["zhenya", "evgeny", "evgeniy", "evgenii", "eugene", "yauheni", "yauhen", "yevhen"],
  ["kolya", "nikolai", "nikolay", "mikalai", "mykola"],
  ["nikita", "mikita"],
  ["misha", "mikhail", "michael", "mykhailo", "michal"],
  ["pasha", "pavel", "paul", "pavlo"],
  ["kostya", "konstantin", "kanstantsin", "kostiantyn"],
  ["sergey", "sergei", "siarhei", "serhii", "serezha", "seryozha"],
  ["andrey", "andrei", "andrew", "andrii", "andriy"],
  ["tema", "artem", "artyom", "artsiom"],
  ["egor", "yegor", "yahor"],
  ["igor", "ihar", "ihor"],
  ["denis", "dzianis", "den"],
  ["roma", "roman", "raman"],
  ["ilya", "illia", "ilia"],
  ["kirill", "kiryl", "kiryll"],
  ["vitya", "viktor", "victor", "viktar"],
  ["vitalik", "vitali", "vitaly", "vitalii"],
  ["slava", "viachaslau", "vyacheslav", "viacheslav"],
  ["stas", "stanislav", "stanislau"],
  ["lyonya", "leonid", "leanid"],
  ["gena", "gennady", "genadi", "gennadiy", "henadzi"],
  ["matvey", "matvei", "matsvei"],
  ["yarik", "yaroslav", "yaraslau"],
  ["max", "maksim", "maxim"],
  ["bogdan", "bahdan", "bohdan"],
  ["gleb", "hleb"],
  ["timur", "tsimur", "tymur"],
  ["valya", "valentin", "valiantsin"],
  ["yura", "yury", "yuri", "yuriy"],
  ["seva", "vsevolod", "usevalad"],
  ["tolya", "anatol", "anatoly", "anatoli"],
  ["zhora", "georgy", "georgiy", "heorhi"],
  ["danya", "daniil", "danila"],
  ["arseni", "arseniy", "arseny"],
  ["yan", "ian"],
  ["nastya", "anastasia", "anastasiya", "nastassia"],
  ["katya", "kate", "ekaterina", "katsiaryna", "kateryna"],
  ["liza", "elizaveta", "lizaveta", "yelizaveta"],
  ["dasha", "daria", "darya", "dariya"],
  ["polya", "polina", "palina"],
  ["tanya", "tatiana", "tatsiana", "tetiana"],
  ["ira", "irina", "iryna"],
  ["yulia", "yuliya", "julia"],
  ["olya", "olga", "volha"],
  ["natasha", "natalia", "natallia", "natalya"],
  ["anya", "anna", "hanna", "ganna"],
  ["sveta", "svetlana", "sviatlana"],
  ["masha", "maria", "mariia", "maryia"],
  ["rita", "margarita", "marharyta"],
  ["vika", "victoria", "viktoria", "viktoryia"],
  ["lera", "valeria", "valeriya", "valeryia"],
  ["nadya", "nadezhda", "nadzeya"],
  ["angelina", "anhelina"],
  ["ksyusha", "kseniya", "ksenia"],
  ["sonya", "sofia", "sofiya"],
];

const groupsByName = new Map<string, Set<string>>();

FIRST_NAME_GROUPS.forEach((group) => {
  group.forEach((name) => {
    const equivalents = groupsByName.get(name) ?? new Set<string>();
    group.forEach((other) => equivalents.add(other));
    groupsByName.set(name, equivalents);
  });
});

/**
 * Whether two different first names refer to the same name - a short form
 * and the full one, or two transliterations of it (e.g. "Vlad" and
 * "Uladzislau"). Identical names aren't aliases: they're simply equal.
 */
export const areFirstNameAliases = (a: string, b: string): boolean => {
  const normalizedA = normalizeString(a);
  const normalizedB = normalizeString(b);

  return normalizedA !== normalizedB && Boolean(groupsByName.get(normalizedA)?.has(normalizedB));
};
