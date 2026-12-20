function splitScoreParts(value: number): { intPart: number; decDigits: string } {
  const truncated = Math.trunc(Math.abs(value) * 100 + 1e-9) / 100;
  const intPart = Math.trunc(truncated);
  const decStr = truncated.toFixed(2).split('.')[1].replace(/0+$/, '');
  return { intPart, decDigits: decStr };
}

export function terbilangArab(n: number): string {
  const { intPart, decDigits } = splitScoreParts(n);
  const digitWords = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];

  const spellInt = (v: number): string => {
    if (v === 0) return 'صفر';
    const ones = [
      '', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
      'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'
    ];
    const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
    if (v < 20) {
      return ones[v];
    } else if (v < 100) {
      const unit = v % 10;
      const ten = Math.floor(v / 10);
      return unit === 0 ? tens[ten] : `${ones[unit]} و ${tens[ten]}`;
    } else if (v === 100) {
      return 'مائة';
    }
    return v.toString();
  };

  const base = spellInt(intPart);
  if (!decDigits) return base;
  const frac = decDigits.split('').map((d) => digitWords[Number(d)]).join(' ');
  return `${base} فاصلة ${frac}`;
}

export function terbilangIndo(angka: number): string {
  const { intPart, decDigits } = splitScoreParts(angka);
  const satuan = ['Nol', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

  const spellInt = (v: number): string => {
    if (v < 12) {
      return satuan[v];
    } else if (v < 20) {
      return satuan[v - 10] + ' Belas';
    } else if (v < 100) {
      const unit = v % 10;
      const ten = Math.floor(v / 10);
      return unit === 0 ? satuan[ten] + ' Puluh' : satuan[ten] + ' Puluh ' + satuan[unit];
    } else if (v === 100) {
      return 'Seratus';
    }
    return v.toString();
  };

  const base = spellInt(intPart);
  if (!decDigits) return base;
  const frac = decDigits.split('').map((d) => satuan[Number(d)]).join(' ');
  return `${base} Koma ${frac}`;
}
