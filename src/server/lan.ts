import { createSocket, type Socket } from 'node:dgram';
import { networkInterfaces } from 'node:os';

const serviceName = '_nora._tcp.local';
const instanceName = 'Nora._nora._tcp.local';
const hostName = 'Nora.local';

export function isPrivateLanAddress(address: string) {
  const ip = address.replace(/^::ffff:/, '').split('%')[0] ?? '';
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  const numbers = parts.map((part) => Number(part));
  if (numbers.some((number) => !Number.isInteger(number) || number < 0 || number > 255))
    return false;
  const [first, second] = numbers;
  return (
    first === 10 ||
    (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 169 && second === 254)
  );
}

export function lanIPv4Addresses() {
  const found = new Set<string>();
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.internal || entry.family !== 'IPv4') continue;
      if (isPrivateLanAddress(entry.address)) found.add(entry.address);
    }
  }
  return [...found];
}

export function lanHosts(port: number, addresses = lanIPv4Addresses()) {
  return addresses.map((address) => `${address}:${port}`);
}

function encodeName(name: string) {
  return Buffer.concat([
    ...name
      .split('.')
      .filter(Boolean)
      .map((label) => {
        const text = Buffer.from(label);
        return Buffer.concat([Buffer.from([text.length]), text]);
      }),
    Buffer.from([0]),
  ]);
}

function u16(value: number) {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16BE(value);
  return bytes;
}

function u32(value: number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

function record(name: string, type: number, data: Buffer) {
  return Buffer.concat([encodeName(name), u16(type), u16(1), u32(120), u16(data.length), data]);
}

function announcement(port: number, addresses: string[]) {
  const txt = Buffer.from('v=1');
  const records = addresses.flatMap((address) => {
    const ip = Buffer.from(address.split('.').map((part) => Number(part)));
    return [
      record(serviceName, 12, encodeName(instanceName)),
      record(instanceName, 33, Buffer.concat([u16(0), u16(0), u16(port), encodeName(hostName)])),
      record(hostName, 1, ip),
      record(instanceName, 16, Buffer.concat([Buffer.from([txt.length]), txt])),
    ];
  });
  const header = Buffer.alloc(12);
  header.writeUInt16BE(0x8400, 2);
  header.writeUInt16BE(records.length, 6);
  return Buffer.concat([header, ...records]);
}

function asksForNora(message: Buffer) {
  if (message.length < 12 || message.readUInt16BE(2) & 0x8000 || message.readUInt16BE(4) < 1)
    return false;
  return message.includes(Buffer.from('_nora'));
}

function openAnnounceSocket(shared: boolean) {
  if (!shared) return createSocket({ type: 'udp4' });
  try {
    return createSocket({ type: 'udp4', reuseAddr: true, reusePort: true });
  } catch {
    return createSocket({ type: 'udp4', reuseAddr: true });
  }
}

export function announceNora(port: number, addresses: string[]) {
  if (!Number.isInteger(port) || port < 1 || port > 65535 || addresses.length === 0)
    return () => {};
  let stopped = false;
  let fellBack = false;
  let socket: Socket = openAnnounceSocket(true);
  const send = () => {
    if (stopped) return;
    socket.send(announcement(port, addresses), 5353, '224.0.0.251');
  };
  const receive = (message: Buffer) => {
    if (!stopped && asksForNora(message)) send();
  };
  const fail = (error: Error) => {
    console.error(`Nora could not announce on the local network: ${error.message}`);
  };
  socket.on('error', (error) => {
    fail(error);
    if (stopped || fellBack) return;
    fellBack = true;
    socket.close();
    socket = openAnnounceSocket(false);
    socket.on('error', fail);
    socket.on('message', receive);
    socket.bind(0, () => {
      try {
        socket.setMulticastTTL(255);
      } catch (cause) {
        fail(cause instanceof Error ? cause : new Error(String(cause)));
      }
      send();
    });
  });
  socket.on('message', receive);
  socket.bind(5353, () => {
    if (stopped) return;
    try {
      socket.addMembership('224.0.0.251');
      socket.setMulticastTTL(255);
    } catch (error) {
      fail(error instanceof Error ? error : new Error(String(error)));
    }
    send();
  });
  const timer = setInterval(send, 15_000);
  timer.unref?.();
  return () => {
    stopped = true;
    clearInterval(timer);
    socket.close();
  };
}
