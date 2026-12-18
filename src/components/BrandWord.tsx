const wordmark = 'url(/images/kagzi/wordmark.png) center / contain no-repeat';

export default function BrandWord() {
  return (
    <span
      role="img"
      aria-label="Kagzi"
      style={{ display: 'inline-block', width: 112, height: 26, backgroundColor: 'currentColor', mask: wordmark }}
    />
  );
}
