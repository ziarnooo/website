import { useEffect, useState } from 'preact/hooks';
import SplitFlapText from './SplitFlapText.jsx';

const phrases = [
  'Wrocław, Poland',
  'Kitesurfing, Brasil',
  'Riding motorbike somewhere',
  'Running'
];

const clocks = {
  Poland: new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' }),
  Brasil: new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' })
};

export default function FooterStatus() {
  const [mounted, setMounted] = useState(false);
  const [compact, setCompact] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const media = matchMedia('(max-width: 600px)');
    setCompact(media.matches);
    const onResize = () => setCompact(media.matches);
    media.addEventListener('change', onResize);
    setMounted(true);
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => { clearInterval(timer); media.removeEventListener('change', onResize); };
  }, []);

  const clock = (phraseIndex === 1 ? clocks.Brasil : clocks.Poland).format(now);

  return (
    <div class="footer-status">
      {mounted && !compact ? (
        <SplitFlapText
          words={phrases}
          flipDuration={0.12}
          stagger={0.025}
          cycleDelay={3200}
          charset="alphanumeric"
          flipsPerChar={5}
          order="left"
          align="left"
          tileStyle="board"
          tileColor="#272039"
          textColor="#f8f6ff"
          glare={0}
          depth={0}
          tileRadius={2}
          gap={2}
          fontSize={13}
          loop
          padTo={4}
          intro
          onPhraseChange={setPhraseIndex}
        />
      ) : <span class="footer-fallback">Wrocław, Poland</span>}
      <time class="footer-time">{clock}</time>
    </div>
  );
}
