import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Mascot } from './components/Mascot';

function LauncherPortrait({ button }: { button: HTMLButtonElement }) {
  const [active, setActive] = useState(true);
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    function synchronize() {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      setActive(!expanded);
      if (expanded) setHasOpened(true);
    }

    const observer = new MutationObserver(synchronize);
    observer.observe(button, { attributeFilter: ['aria-expanded'] });
    synchronize();
    return () => observer.disconnect();
  }, [button]);

  return (
    <Mascot
      active={active}
      className="launcher-mascot"
      entrance={hasOpened ? undefined : 'walk'}
      size={160}
    />
  );
}

export function mountNotesLauncher(target: HTMLElement) {
  const button = target.closest('button');
  if (button) createRoot(target).render(<LauncherPortrait button={button} />);
}
