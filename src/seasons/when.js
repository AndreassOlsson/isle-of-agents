// Which season a day belongs to. The mine is the plain one, so it has the long stretch in the middle of the year.
//   Halloween  1 October to 5 November      Christmas  6 November to the end of February
//   Spring     1 March to 31 May            Summer     1 June to 30 September
export const seasonOf = (d) => {
  const m = d.getMonth() + 1,
    day = d.getDate();
  return m === 10 || (m === 11 && day <= 5) ? 'halloween' : m >= 11 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : 'summer';
};
