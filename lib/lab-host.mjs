export const labCanonicalOrigin = 'https://www.28dayslab.space';
export const labHomePath = '/';
export const labDomainPattern = String.raw`(?:www\.)?28dayslab\.space`;
const labDomain = new RegExp(String.raw`^${labDomainPattern}(?::\d+)?$`);

export function labHomeHref(host) {
  return labDomain.test(host?.toLowerCase() ?? '') ? labHomePath : '/lab';
}
