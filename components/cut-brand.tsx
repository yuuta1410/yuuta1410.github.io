import Image from 'next/image';

export const cutMark = '/yuuta-cut-mark.svg';

export function CutBrand({ name = 'Yuuta' }: { name?: string }) {
  return (
    <>
      <Image className="cut-brand-mark" src={cutMark} alt="" width={38} height={38} unoptimized />
      <span className="cut-brand-word">{name}</span>
    </>
  );
}
