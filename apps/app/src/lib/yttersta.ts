interface Nav<T> { getId: () => string | undefined; getParent: () => T | undefined }

/** Skärmen ytterst i appen, under routerns egen rot. På iPhone är det bara den som får bestämma färgen på klockan, flikarna och hyllans egna sidor räknas inte. */
export function yttersta<T extends Nav<T>>(nav: T): T {
  let n = nav;
  for (let p = n.getParent(); p && p.getId() !== "__root"; p = n.getParent()) n = p;
  return n;
}
