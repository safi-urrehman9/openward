/** Score options are written "4 Spontaneous"; the number becomes a badge at the end of the row.
 *  Age ranges such as "1 to 4 years" are not points, so they stay as written. */
export function optionPoints(option: string): { points: string; text: string } | null {
const m = /^(-?\d+|NT)\s+(?!to\b|or\b)(.+)$/.exec(option);
return m ? { points: m[1], text: m[2] } : null;
}
