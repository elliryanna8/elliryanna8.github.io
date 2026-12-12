/* loads tesseract.js's worker, serving its language file from eng-traineddata.wasm (the host refuses .gz files) */
(function(){var f=self.fetch.bind(self);self.fetch=function(u,o){if(typeof u==='string'&&/\/eng\.traineddata(\.gz)?$/.test(u))u=u.replace(/eng\.traineddata(\.gz)?$/,'eng-traineddata.wasm');return f(u,o)}})();
importScripts('worker.min.js');
