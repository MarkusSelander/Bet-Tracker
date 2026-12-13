import { cn } from '../lib/utils';

export default function BrandMark({ className }) {
  return <img src={`${process.env.PUBLIC_URL}/mark.svg`} alt="" className={cn('h-8 w-8 shrink-0', className)} />;
}
