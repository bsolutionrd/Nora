import type { VaultActivityEntry, VaultActivityReason } from './contracts';

export const vaultReasons: Record<VaultActivityReason, string> = {
  owner: 'Tú lo solicitaste',
  asked: 'Tú lo pediste',
  schedule: 'Programación',
  always: 'Siempre para este sitio',
  allowed: 'Tú lo permitiste',
  revoked: 'Quitaste el acceso',
  entered: 'Tú lo escribiste',
  picked: 'Tú lo elegiste',
  mailbox: 'Desde tu correo',
  readonly: 'Trabajo de solo lectura',
  background: 'Trabajo en segundo plano',
  injection: 'Una página tenía instrucciones',
  unrequested: 'Tú no lo mencionaste',
  rule: 'Tu regla',
  payment: 'Tú lo aprobaste',
  code_typed: 'Tú lo aprobaste',
  said_yes: 'Tú lo aprobaste',
};

function formatMoney(amount: { minor: number; currency: string }, locale?: string) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency: amount.currency });
  return format.format(amount.minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}

function site(origin: string) {
  try {
    return new URL(origin).host.replace(/^www\./, '');
  } catch {
    return 'Sitio web';
  }
}

export function vaultActivityTitle(entry: VaultActivityEntry, locale?: string) {
  const where = site(entry.origin);
  const amount = entry.amount ? `${formatMoney(entry.amount, locale)} ` : '';
  const card = entry.itemKind === 'card';
  switch (entry.action) {
    case 'card':
      return `Se envió la tarjeta por ${amount}en ${where}`;
    case 'uncertain':
      return `Resultado desconocido en ${where}`;
    case 'permission':
      return card ? 'Se cambió el permiso de pago' : `Se cambió el acceso a ${where}`;
    case 'reveal':
      return card ? 'Se mostró un valor guardado de la tarjeta' : `Se mostró un valor guardado de ${where}`;
    case 'session':
      return `Se abrió una sesión guardada en ${where}`;
    case 'code':
      return `Se escribió un código en ${where}`;
    case 'held':
      return card ? `No se pagó en ${where}` : `No se inició sesión en ${where}`;
    case 'asked':
      return card ? `Se pidió pagar ${amount}en ${where}` : `Se pidió iniciar sesión en ${where}`;
    default:
      return `Se envió un inicio de sesión a ${where}`;
  }
}
