/** How an alliance is named in the header. */
export function allianceTitle(tag: string, name: string): string {
  return tag ? `[${tag}] ${name}` : name;
}
