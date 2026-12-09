import { SMTPServer } from 'smtp-server';

export async function startMailCapture(port = 0) {
  const messages = [];
  let reject = false;
  const server = new SMTPServer({
    disableReverseLookup: true,
    closeTimeout: 1000,
    disabledCommands: ['AUTH', 'STARTTLS'],
    size: 16384,
    onData(stream, session, complete) {
      const chunks = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('error', complete);
      stream.on('end', () => {
        if (reject) {
          const error = new Error('Synthetic provider rejection');
          error.responseCode = 550;
          complete(error);
          return;
        }
        const text = Buffer.concat(chunks)
          .toString('utf8')
          .replace(/=\r?\n/g, '')
          .replaceAll('=3D', '=');
        const link = text.match(
          /https?:\/\/[^\s]+#token=[a-zA-Z0-9_-]{43}/,
        )?.[0];
        if (link) {
          for (const { address } of session.envelope.rcptTo)
            messages.push({ address, link });
          if (messages.length > 200) messages.shift();
        }
        complete();
      });
    },
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    port: server.server.address().port,
    setReject(value) {
      reject = value;
    },
    take(address) {
      const index = messages.findIndex(
        (message) => message.address === address,
      );
      return index === -1 ? null : messages.splice(index, 1)[0].link;
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
