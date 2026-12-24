import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SMTPServer } from 'smtp-server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const email = {
  to: 'ada@example.com',
  subject: 'Hello',
  text: 'Tom & "Jerry" <script>',
  action: { label: 'Open', url: 'https://notes.example/?a=1&b=2' },
};

let folder = '';
beforeEach(async () => {
  vi.resetModules();
  folder = await mkdtemp(join(tmpdir(), 'email-test-'));
  vi.spyOn(process, 'cwd').mockReturnValue(folder);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await rm(folder, { recursive: true, force: true });
});

it('escapes text and links in the HTML version', async () => {
  const { renderEmail } = await import('@/lib/email');
  const { html, text } = renderEmail(email);
  expect(html).toContain('Tom &amp; &quot;Jerry&quot; &lt;script&gt;');
  expect(html).toContain('href="https://notes.example/?a=1&amp;b=2"');
  expect(text).toContain('Open: https://notes.example/?a=1&b=2');
});

it('goes to the SMTP server when one is set', async () => {
  const received: string[] = [];
  const server = new SMTPServer({
    authOptional: true,
    disabledCommands: ['STARTTLS'],
    onData(stream, _session, done) {
      let message = '';
      stream.on('data', (chunk) => {
        message += chunk;
      });
      stream.on('end', () => {
        received.push(message);
        done();
      });
    },
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.server.address() as { port: number };
  vi.stubEnv('SMTP_URL', `smtp://127.0.0.1:${port}`);
  try {
    const { sendEmail } = await import('@/lib/email');
    await sendEmail(email);
  } finally {
    await new Promise<void>((done) => server.close(done));
  }
  expect(received[0]).toMatch(/^To: ada@example\.com/m);
  expect(received[0]).toMatch(/^Subject: Hello/m);
});

it('logs a failed delivery instead of failing the request', async () => {
  vi.stubEnv('SMTP_URL', 'smtp://127.0.0.1:1');
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { sendEmailLater } = await import('@/lib/email');
  sendEmailLater(email);
  await vi.waitFor(() => expect(log).toHaveBeenCalled());
  expect(log.mock.calls[0]?.[0]).toBe('Could not send "Hello":');
});

it('goes to a local folder when no server is set', async () => {
  const { sendEmail, outboxFolder } = await import('@/lib/email');
  await rm(outboxFolder, { recursive: true, force: true });
  await sendEmail(email);
  const [file] = await readdir(outboxFolder);
  expect(JSON.parse(await readFile(join(outboxFolder, file ?? ''), 'utf8'))).toMatchObject(email);
});
