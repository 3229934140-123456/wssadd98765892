const parseArr = (s: any): any[] => {
  if (Array.isArray(s)) return s;
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return typeof s === 'string' ? [s] : [];
  }
};

const parseObj = (s: any): Record<string, any> => {
  if (s && typeof s === 'object') return s;
  if (!s) return {};
  try {
    const v = JSON.parse(s);
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};

const stringifyArr = (a: any): string => {
  if (typeof a === 'string') return a;
  return JSON.stringify(Array.isArray(a) ? a : []);
};

const stringifyObj = (o: any): string => {
  if (typeof o === 'string') return o;
  return JSON.stringify(o && typeof o === 'object' ? o : {});
};

export const serializeIssue = (issue: any) => {
  if (!issue) return issue;
  return {
    ...issue,
    trialPages: parseArr(issue.trialPages),
    originalWorkTags: parseArr(issue.originalWorkTags),
    contentWarnings: parseArr(issue.contentWarnings),
  };
};

export const serializeVersion = (v: any) => {
  if (!v) return v;
  return {
    ...v,
    trialPages: parseArr(v.trialPages),
    originalWorkTags: parseArr(v.originalWorkTags),
    contentWarnings: parseArr(v.contentWarnings),
  };
};

export const serializeReviewRecord = (r: any) => {
  if (!r) return r;
  return {
    ...r,
    selectedReasons: parseArr(r.selectedReasons),
    reasonMappings: parseObj(r.reasonMappings),
  };
};

export const serializeAppeal = (a: any) => {
  if (!a) return a;
  return {
    ...a,
    supplementaryFiles: parseArr(a.supplementaryFiles),
  };
};

export const serializeAppealMessage = (m: any) => {
  if (!m) return m;
  return {
    ...m,
    content: m.content || '',
    messageType: m.messageType || 'REPLY',
  };
};

export { parseArr, stringifyArr, parseObj, stringifyObj };
