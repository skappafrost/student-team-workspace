import { InfoButton } from '@/components/ui/info-button';
import type { InfobarContent } from '@/components/ui/infobar';

interface HeadingProps {
  title: string;
  description: string;
  infoContent?: InfobarContent;
}

export function Heading({ title, description, infoContent }: HeadingProps) {
  return (
    <div className='min-w-0'>
      <div className='flex items-center gap-2'>
        <h1 className='orbit-display text-3xl font-semibold tracking-tight'>{title}</h1>
        {infoContent && (
          <div className='pt-1'>
            <InfoButton content={infoContent} />
          </div>
        )}
      </div>
      <p className='text-muted-foreground mt-1.5 max-w-2xl text-xs leading-snug font-medium tracking-wide'>
        {description}
      </p>
    </div>
  );
}
