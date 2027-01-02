// Zero-dependency VS Code extension wired to "kovrent lsp"
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');

let lspProc = null;
let seq = 1;
const pending = new Map();
let buf = Buffer.alloc(0);

function send(msg) {
  if (!lspProc) return;
  const body = Buffer.from(JSON.stringify(msg), 'utf8');
  lspProc.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
  lspProc.stdin.write(body);
}

function request(method, params) {
  const id = seq++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    send({ jsonrpc: '2.0', id, method, params });
  });
}

function activate(context) {
  const diags = vscode.languages.createDiagnosticCollection('kovrent');
  const bundledBin = path.resolve(__dirname, 'bin/kovrent.mjs');
  const binPath = fs.existsSync(bundledBin) ? bundledBin : path.resolve(__dirname, '../../bin/kovrent.mjs');
  lspProc = spawn(process.execPath, [binPath, 'lsp'], { stdio: ['pipe', 'pipe', 'pipe'] });

  lspProc.stdout.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (true) {
      const idx = buf.indexOf('\r\n\r\n');
      if (idx === -1) break;
      const m = buf.slice(0, idx).toString('ascii').match(/Content-Length:\s*(\d+)/i);
      if (!m) break;
      const len = Number(m[1]);
      if (buf.length < idx + 4 + len) break;
      const msg = JSON.parse(buf.slice(idx + 4, idx + 4 + len).toString('utf8'));
      buf = buf.slice(idx + 4 + len);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg.result);
        pending.delete(msg.id);
      } else if (msg.method === 'textDocument/publishDiagnostics') {
        const uri = vscode.Uri.parse(msg.params.uri);
        diags.set(uri, msg.params.diagnostics.map((d) => new vscode.Diagnostic(
          new vscode.Range(d.range.start.line, d.range.start.character, d.range.end.line, d.range.end.character),
          d.message,
          vscode.DiagnosticSeverity.Error
        )));
      }
    }
  });

  request('initialize', { capabilities: {} });

  context.subscriptions.push(
    diags,
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (doc.languageId === 'kovrent') send({ jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument: { uri: doc.uri.toString(), languageId: 'kovrent', version: doc.version, text: doc.getText() } } });
    }),
    vscode.workspace.onDidChangeTextDocument((ev) => {
      if (ev.document.languageId === 'kovrent') send({ jsonrpc: '2.0', method: 'textDocument/didChange', params: { textDocument: { uri: ev.document.uri.toString(), version: ev.document.version }, contentChanges: [{ text: ev.document.getText() }] } });
    }),
    vscode.languages.registerCompletionItemProvider('kovrent', {
      async provideCompletionItems(doc, pos) {
        const res = await request('textDocument/completion', { textDocument: { uri: doc.uri.toString() }, position: { line: pos.line, character: pos.character } });
        return (res || []).map((it) => {
          const ci = new vscode.CompletionItem(it.label, it.kind === 14 ? vscode.CompletionItemKind.Keyword : vscode.CompletionItemKind.Function);
          ci.detail = it.detail;
          if (it.documentation) ci.documentation = it.documentation;
          return ci;
        });
      },
    }),
    vscode.languages.registerHoverProvider('kovrent', {
      async provideHover(doc, pos) {
        const res = await request('textDocument/hover', { textDocument: { uri: doc.uri.toString() }, position: { line: pos.line, character: pos.character } });
        return res ? new vscode.Hover(new vscode.MarkdownString(res.contents.value)) : null;
      },
    })
  );
}

function deactivate() {
  if (lspProc) { send({ jsonrpc: '2.0', method: 'exit' }); lspProc = null; }
}

module.exports = { activate, deactivate };
