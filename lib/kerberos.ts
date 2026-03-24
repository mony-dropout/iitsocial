function splitEntryNumber(entryNumber: string) {
  const value = entryNumber.trim();
  if (value.length < 11) {
    return null;
  }

  const year = value.slice(0, 4);
  const programCode = value.slice(4, 7);
  const lastFour = value.slice(-4);

  if (!/^\d{4}$/.test(year) || !/^[A-Za-z0-9]{3}$/.test(programCode) || !/^\d{4}$/.test(lastFour)) {
    return null;
  }

  return { year, programCode, lastFour };
}

export function getKerberosIdFromEntryNumber(entryNumber: string): string | null {
  const parts = splitEntryNumber(entryNumber);
  if (!parts) {
    return null;
  }

  return `${parts.programCode.toLowerCase()}${parts.year.slice(2)}${parts.lastFour}`;
}

export function getIitdEmailFromEntryNumber(entryNumber: string): string | null {
  const kerberosId = getKerberosIdFromEntryNumber(entryNumber);
  return kerberosId ? `${kerberosId}@iitd.ac.in` : null;
}
