export default function MockIcon({
  index
}: {
  index: number;
}) {
  const paths = ["M5 3h14v18H5z M9 8h6M9 12h6M9 16h3", "M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z", "M3 21h18M6 17V9m6 8V3m6 14v-5", "M12 3a4 4 0 1 0 .01 0M4 21a8 7 0 0 1 16 0z"];
  return <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[index]} stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}
