/**
 * EdgeEver plugin · Mermaid MindMap Preview
 *
 * Renders a mermaid `mindmap` code block as a standard radial mind map.
 * EdgeEver's built-in mermaid (v12.3.0) supports the mindmap grammar but
 * initializes it with layout:"dagre", which draws a top-down tree instead
 * of a radial map. This plugin re-renders the block with layout
 * "cose-bilkent" (mermaid's own default for mindmaps) inside a dialog panel.
 *
 * Usage:
 *  1. Open a note containing a ```mermaid mindmap code block.
 *  2. Either select the code block text, or just run the command with
 *     nothing selected — the first mindmap block in the note is used.
 *  3. Run the command "Mermaid MindMap Preview" from the note toolbar menu.
 *
 * The mermaid ESM bundle is loaded lazily from jsDelivr CDN
 * (declared in manifest.networkHosts) the first time the panel opens.
 */

/* global import */

const MERMAID_CDN = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";

let mermaidPromise = null;

function loadMermaid() {
  if (!mermaidPromise) {
    // jsDelivr serves an ESM shim that re-exports from chunk files;
    // import the package entry so relative chunk imports resolve.
    mermaidPromise = import(/* @vite-ignore */ MERMAID_CDN)
      .then((mod) => {
        const mermaid = mod.default || mod;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          // No forced layout here: mermaid picks cose-bilkent for mindmaps.
        });
        return mermaid;
      })
      .catch((err) => {
        mermaidPromise = null;
        throw err;
      });
  }
  return mermaidPromise;
}

/**
 * Extract the first mermaid mindmap block from markdown.
 * Returns the mermaid source string, or null.
 */
function findMindmapBlock(markdown, selection) {
  const candidates = [];

  if (selection && !selection.empty && selection.text && /mindmap\b/.test(selection.text)) {
    candidates.push(selection.text.trim());
  }

  const re = /```mermaid\s*\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(markdown)) !== null) {
    const body = m[1];
    if (/^\s*mindmap\b/m.test(body)) {
      candidates.push(body.trim());
    }
  }

  return candidates.length > 0 ? candidates[0] : null;
}

/** Frontmatter-style config that forces the radial layout, in case the
 *  loaded mermaid version defaults differently. */
function wrapWithLayoutFrontmatter(code) {
  if (/^---\s*\n/.test(code) || /^\s*%%\{init/.test(code)) {
    return code; // author already pinned config
  }
  return "---\nconfig:\n  layout: cose-bilkent\n---\n" + code;
}

export default {
  activate(context) {
    const disposed = [];

    const command = context.commands.register({
      id: "mindmap-preview",
      title: "Mermaid MindMap Preview",
      listed: true,
      menu: true,
      run: async () => {
        let doc = null;
        try {
          doc = await context.editor.getDocument();
        } catch (err) {
          doc = null;
        }

        let markdown = doc && doc.contentMarkdown ? doc.contentMarkdown : null;
        if (!markdown) {
          context.ui.showNotice("Open a note with a mermaid mindmap block first.");
          return;
        }

        let selection = null;
        try {
          selection = await context.editor.getSelection();
        } catch (err) {
          selection = null;
        }

        const code = findMindmapBlock(markdown, selection);
        if (!code) {
          context.ui.showNotice("No mermaid mindmap block found in this note.");
          return;
        }

        try {
          const mermaid = await loadMermaid();
          const source = wrapWithLayoutFrontmatter(code);
          const renderResult = await mermaid.render(
            "edgeever-mindmap-preview-" + Date.now(),
            source
          );
          const svg =
            (renderResult && renderResult.svg) ||
            (renderResult && typeof renderResult === "string" ? renderResult : "");
          if (!svg) {
            context.ui.showNotice("Mermaid returned no SVG.");
            return;
          }
          await context.ui.panels.open("mindmap-preview-panel", { svg });
        } catch (err) {
          const message = err && err.message ? err.message : String(err);
          context.ui.showNotice("Mermaid render failed: " + message);
        }
      },
    });
    disposed.push(command);

    const panel = context.ui.panels.register({
      id: "mindmap-preview-panel",
      title: "Mermaid MindMap Preview",
      purpose: "preview",
      presentation: "dialog",
      mount(container, { shell, state }) {
        // state may be missing if the panel is opened without arguments
        // (e.g. from the panel list); fall back to a hint message.
        const svg = state && state.svg ? String(state.svg) : "";

        if (shell && typeof shell.set === "function") {
          try {
            shell.set({
              header: {
                title: "Mermaid MindMap Preview",
                description: svg
                  ? "Rendered with radial layout (cose-bilkent)"
                  : "Run the command from a note with a mindmap block",
                actions: [],
              },
              empty: svg ? null : { title: "Nothing to render" },
              onAction: () => {},
            });
          } catch (err) {
            /* shell.set is optional; ignore hosts that reject unknown keys */
          }
        }

        container.style.padding = "0";
        container.innerHTML = svg
          ? '<div class="mindmap-preview__wrap"></div>'
          : '<div class="mindmap-preview__empty">Run "Mermaid MindMap Preview" from a note containing a mermaid mindmap code block.</div>';

        if (svg) {
          const wrap = container.querySelector(".mindmap-preview__wrap");
          wrap.innerHTML = svg;
          const svgEl = wrap.querySelector("svg");
          if (svgEl) {
            svgEl.style.width = "100%";
            svgEl.style.height = "auto";
            svgEl.style.maxHeight = "78vh";
          }
        }
      },
    });
    disposed.push(panel);

    return () => {
      for (const d of disposed) {
        try {
          d();
        } catch (err) {
          /* noop */
        }
      }
    };
  },
};
