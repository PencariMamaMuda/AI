/* Bridge to Android. Every call goes through the whitelisted PrismaAndroid interface injected by
 * DesktopActivity. Results are always JSON: {ok:true,...} or {ok:false,error:"..."}.
 *
 *   PrismaNative.call('getUser')                    -> synchronous result object
 *   await PrismaNative.async('fsPaste', a, b, c)    -> Promise; Java gets a callback id as last argument
 *   PrismaNative.on('browser', fn)                  -> events pushed from Java (browser navigation, lifecycle)
 */
(function () {
  'use strict';
  var A = window.PrismaAndroid;
  var callbacks = {};
  var listeners = {};
  var seq = 0;

  function parse(s) {
    try { return JSON.parse(s); } catch (e) { return { ok: false, error: 'Unreadable response from Android.' }; }
  }

  var N = {
    available: !!A,

    call: function (name) {
      var args = Array.prototype.slice.call(arguments, 1);
      if (!A || typeof A[name] !== 'function') return { ok: false, error: 'This feature is not available (' + name + ').' };
      try { return parse(A[name].apply(A, args)); }
      catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
    },

    async: function (name) {
      var args = Array.prototype.slice.call(arguments, 1);
      return new Promise(function (resolve) {
        if (!A || typeof A[name] !== 'function') { resolve({ ok: false, error: 'This feature is not available (' + name + ').' }); return; }
        var id = 'c' + (++seq);
        callbacks[id] = resolve;
        try { A[name].apply(A, args.concat([id])); }
        catch (e) { delete callbacks[id]; resolve({ ok: false, error: String((e && e.message) || e) }); }
      });
    },

    /* fire-and-forget calls that return nothing useful (browser commands) */
    send: function (name) {
      var args = Array.prototype.slice.call(arguments, 1);
      if (!A || typeof A[name] !== 'function') return;
      try { A[name].apply(A, args); } catch (e) { /* ignore */ }
    },

    on: function (type, fn) {
      (listeners[type] = listeners[type] || []).push(fn);
      return function () {
        listeners[type] = (listeners[type] || []).filter(function (f) { return f !== fn; });
      };
    },

    /* invoked by Java */
    _cb: function (id, json) {
      var f = callbacks[id];
      if (f) { delete callbacks[id]; f(parse(json)); }
    },
    _event: function (type, json) {
      var data = parse(json);
      (listeners[type] || []).slice().forEach(function (f) {
        try { f(data); } catch (e) { console.error(e); }
      });
    }
  };

  window.PrismaNative = N;
})();
