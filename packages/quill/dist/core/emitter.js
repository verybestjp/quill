import { EventEmitter } from 'eventemitter3';
import logger from './logger.js';
const debug = logger('quill:events');
const EVENTS = ['selectionchange', 'mousedown', 'mouseup', 'click'];
// 破棄されたエディタを登録が掴み続けないよう WeakRef で持つ
const EMITTERS = [];
EVENTS.forEach(eventName => {
  document.addEventListener(eventName, function () {
    for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
      args[_key] = arguments[_key];
    }
    EMITTERS.slice().forEach(ref => {
      const em = ref.deref();
      if (!em) {
        // 破棄済みのエディタは登録から外す
        EMITTERS.splice(EMITTERS.indexOf(ref), 1);
        return;
      }
      // DOM から外れているエディタには配らない（本家の .ql-container 検索と同じ挙動）
      if (em.container && !em.container.isConnected) return;
      em.handleDOM(...args);
    });
  });
});
class Emitter extends EventEmitter {
  static events = {
    EDITOR_CHANGE: 'editor-change',
    SCROLL_BEFORE_UPDATE: 'scroll-before-update',
    SCROLL_BLOT_MOUNT: 'scroll-blot-mount',
    SCROLL_BLOT_UNMOUNT: 'scroll-blot-unmount',
    SCROLL_OPTIMIZE: 'scroll-optimize',
    SCROLL_UPDATE: 'scroll-update',
    SCROLL_EMBED_UPDATE: 'scroll-embed-update',
    SELECTION_CHANGE: 'selection-change',
    TEXT_CHANGE: 'text-change',
    COMPOSITION_BEFORE_START: 'composition-before-start',
    COMPOSITION_START: 'composition-start',
    COMPOSITION_BEFORE_END: 'composition-before-end',
    COMPOSITION_END: 'composition-end'
  };
  static sources = {
    API: 'api',
    SILENT: 'silent',
    USER: 'user'
  };
  container = null;
  constructor() {
    super();
    this.domListeners = {};
    this.on('error', debug.error);
  }
  connect() {
    let container = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : null;
    this.container = container;
    if (EMITTERS.some(ref => ref.deref() === this)) return;
    EMITTERS.push(new WeakRef(this));
  }
  disconnect() {
    const index = EMITTERS.findIndex(ref => ref.deref() === this);
    // 未登録のときに splice(-1, 1) で他のエディタの登録を外さない
    if (index === -1) return;
    EMITTERS.splice(index, 1);
  }
  emit() {
    for (var _len2 = arguments.length, args = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
      args[_key2] = arguments[_key2];
    }
    debug.log.call(debug, ...args);
    // @ts-expect-error
    return super.emit(...args);
  }
  handleDOM(event) {
    for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) {
      args[_key3 - 1] = arguments[_key3];
    }
    const target = event.composedPath()[0];
    const containsNode = (node, target) => {
      if (target.getRootNode() === document) {
        return node.contains(target);
      }
      while (!node.contains(target)) {
        const root = target.getRootNode();
        if (!root) {
          return false;
        }
        const host = root.host;
        if (!host) {
          return false;
        }
        target = host;
      }
      return true;
    };
    (this.domListeners[event.type] || []).forEach(_ref => {
      let {
        node,
        handler
      } = _ref;
      if (target === node || containsNode(node, target)) {
        handler(event, ...args);
      }
    });
  }
  listenDOM(eventName, node, handler) {
    if (!this.domListeners[eventName]) {
      this.domListeners[eventName] = [];
    }
    this.domListeners[eventName].push({
      node,
      handler
    });
  }
}
export default Emitter;
//# sourceMappingURL=emitter.js.map