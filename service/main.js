import { createRequire } from "node:module";
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  if (mod && typeof mod === "object" || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: true
        });
  }
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __commonJSRetry = (cb, mod) => () => {
  try {
    return mod || cb((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true
    });
};
var __require = /* @__PURE__ */ createRequire(import.meta.url);

// node_modules/asn1/lib/ber/errors.js
var require_errors = __commonJS(function(exports, module) {
  module.exports = {
    newInvalidAsn1Error: function(msg) {
      var e = new Error;
      e.name = "InvalidAsn1Error";
      e.message = msg || "";
      return e;
    }
  };
});

// node_modules/asn1/lib/ber/types.js
var require_types = __commonJS(function(exports, module) {
  module.exports = {
    EOC: 0,
    Boolean: 1,
    Integer: 2,
    BitString: 3,
    OctetString: 4,
    Null: 5,
    OID: 6,
    ObjectDescriptor: 7,
    External: 8,
    Real: 9,
    Enumeration: 10,
    PDV: 11,
    Utf8String: 12,
    RelativeOID: 13,
    Sequence: 16,
    Set: 17,
    NumericString: 18,
    PrintableString: 19,
    T61String: 20,
    VideotexString: 21,
    IA5String: 22,
    UTCTime: 23,
    GeneralizedTime: 24,
    GraphicString: 25,
    VisibleString: 26,
    GeneralString: 28,
    UniversalString: 29,
    CharacterString: 30,
    BMPString: 31,
    Constructor: 32,
    Context: 128
  };
});

// node_modules/safer-buffer/safer.js
var require_safer = __commonJS(function(exports, module) {
  var buffer = __require("buffer");
  var Buffer2 = buffer.Buffer;
  var safer = {};
  var key;
  for (key in buffer) {
    if (!buffer.hasOwnProperty(key))
      continue;
    if (key === "SlowBuffer" || key === "Buffer")
      continue;
    safer[key] = buffer[key];
  }
  var Safer = safer.Buffer = {};
  for (key in Buffer2) {
    if (!Buffer2.hasOwnProperty(key))
      continue;
    if (key === "allocUnsafe" || key === "allocUnsafeSlow")
      continue;
    Safer[key] = Buffer2[key];
  }
  safer.Buffer.prototype = Buffer2.prototype;
  if (!Safer.from || Safer.from === Uint8Array.from) {
    Safer.from = function(value, encodingOrOffset, length) {
      if (typeof value === "number") {
        throw new TypeError('The "value" argument must not be of type number. Received type ' + typeof value);
      }
      if (value && typeof value.length === "undefined") {
        throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value);
      }
      return Buffer2(value, encodingOrOffset, length);
    };
  }
  if (!Safer.alloc) {
    Safer.alloc = function(size, fill, encoding) {
      if (typeof size !== "number") {
        throw new TypeError('The "size" argument must be of type number. Received type ' + typeof size);
      }
      if (size < 0 || size >= 2 * (1 << 30)) {
        throw new RangeError('The value "' + size + '" is invalid for option "size"');
      }
      var buf = Buffer2(size);
      if (!fill || fill.length === 0) {
        buf.fill(0);
      } else if (typeof encoding === "string") {
        buf.fill(fill, encoding);
      } else {
        buf.fill(fill);
      }
      return buf;
    };
  }
  if (!safer.kStringMaxLength) {
    try {
      safer.kStringMaxLength = process.binding("buffer").kStringMaxLength;
    } catch (e) {}
  }
  if (!safer.constants) {
    safer.constants = {
      MAX_LENGTH: safer.kMaxLength
    };
    if (safer.kStringMaxLength) {
      safer.constants.MAX_STRING_LENGTH = safer.kStringMaxLength;
    }
  }
  module.exports = safer;
});

// node_modules/asn1/lib/ber/reader.js
var require_reader = __commonJS(function(exports, module) {
  var assert = __require("assert");
  var Buffer2 = require_safer().Buffer;
  var ASN1 = require_types();
  var errors = require_errors();
  var newInvalidAsn1Error = errors.newInvalidAsn1Error;
  function Reader(data) {
    if (!data || !Buffer2.isBuffer(data))
      throw new TypeError("data must be a node Buffer");
    this._buf = data;
    this._size = data.length;
    this._len = 0;
    this._offset = 0;
  }
  Object.defineProperty(Reader.prototype, "length", {
    enumerable: true,
    get: function() {
      return this._len;
    }
  });
  Object.defineProperty(Reader.prototype, "offset", {
    enumerable: true,
    get: function() {
      return this._offset;
    }
  });
  Object.defineProperty(Reader.prototype, "remain", {
    get: function() {
      return this._size - this._offset;
    }
  });
  Object.defineProperty(Reader.prototype, "buffer", {
    get: function() {
      return this._buf.slice(this._offset);
    }
  });
  Reader.prototype.readByte = function(peek) {
    if (this._size - this._offset < 1)
      return null;
    var b = this._buf[this._offset] & 255;
    if (!peek)
      this._offset += 1;
    return b;
  };
  Reader.prototype.peek = function() {
    return this.readByte(true);
  };
  Reader.prototype.readLength = function(offset) {
    if (offset === undefined)
      offset = this._offset;
    if (offset >= this._size)
      return null;
    var lenB = this._buf[offset++] & 255;
    if (lenB === null)
      return null;
    if ((lenB & 128) === 128) {
      lenB &= 127;
      if (lenB === 0)
        throw newInvalidAsn1Error("Indefinite length not supported");
      if (lenB > 4)
        throw newInvalidAsn1Error("encoding too long");
      if (this._size - offset < lenB)
        return null;
      this._len = 0;
      for (var i = 0;i < lenB; i++)
        this._len = (this._len << 8) + (this._buf[offset++] & 255);
    } else {
      this._len = lenB;
    }
    return offset;
  };
  Reader.prototype.readSequence = function(tag) {
    var seq = this.peek();
    if (seq === null)
      return null;
    if (tag !== undefined && tag !== seq)
      throw newInvalidAsn1Error("Expected 0x" + tag.toString(16) + ": got 0x" + seq.toString(16));
    var o = this.readLength(this._offset + 1);
    if (o === null)
      return null;
    this._offset = o;
    return seq;
  };
  Reader.prototype.readInt = function() {
    return this._readTag(ASN1.Integer);
  };
  Reader.prototype.readBoolean = function() {
    return this._readTag(ASN1.Boolean) === 0 ? false : true;
  };
  Reader.prototype.readEnumeration = function() {
    return this._readTag(ASN1.Enumeration);
  };
  Reader.prototype.readString = function(tag, retbuf) {
    if (!tag)
      tag = ASN1.OctetString;
    var b = this.peek();
    if (b === null)
      return null;
    if (b !== tag)
      throw newInvalidAsn1Error("Expected 0x" + tag.toString(16) + ": got 0x" + b.toString(16));
    var o = this.readLength(this._offset + 1);
    if (o === null)
      return null;
    if (this.length > this._size - o)
      return null;
    this._offset = o;
    if (this.length === 0)
      return retbuf ? Buffer2.alloc(0) : "";
    var str = this._buf.slice(this._offset, this._offset + this.length);
    this._offset += this.length;
    return retbuf ? str : str.toString("utf8");
  };
  Reader.prototype.readOID = function(tag) {
    if (!tag)
      tag = ASN1.OID;
    var b = this.readString(tag, true);
    if (b === null)
      return null;
    var values = [];
    var value = 0;
    for (var i = 0;i < b.length; i++) {
      var byte = b[i] & 255;
      value <<= 7;
      value += byte & 127;
      if ((byte & 128) === 0) {
        values.push(value);
        value = 0;
      }
    }
    value = values.shift();
    values.unshift(value % 40);
    values.unshift(value / 40 >> 0);
    return values.join(".");
  };
  Reader.prototype._readTag = function(tag) {
    assert.ok(tag !== undefined);
    var b = this.peek();
    if (b === null)
      return null;
    if (b !== tag)
      throw newInvalidAsn1Error("Expected 0x" + tag.toString(16) + ": got 0x" + b.toString(16));
    var o = this.readLength(this._offset + 1);
    if (o === null)
      return null;
    if (this.length > 4)
      throw newInvalidAsn1Error("Integer too long: " + this.length);
    if (this.length > this._size - o)
      return null;
    this._offset = o;
    var fb = this._buf[this._offset];
    var value = 0;
    for (var i = 0;i < this.length; i++) {
      value <<= 8;
      value |= this._buf[this._offset++] & 255;
    }
    if ((fb & 128) === 128 && i !== 4)
      value -= 1 << i * 8;
    return value >> 0;
  };
  module.exports = Reader;
});

// node_modules/asn1/lib/ber/writer.js
var require_writer = __commonJS(function(exports, module) {
  var assert = __require("assert");
  var Buffer2 = require_safer().Buffer;
  var ASN1 = require_types();
  var errors = require_errors();
  var newInvalidAsn1Error = errors.newInvalidAsn1Error;
  var DEFAULT_OPTS = {
    size: 1024,
    growthFactor: 8
  };
  function merge(from, to) {
    assert.ok(from);
    assert.equal(typeof from, "object");
    assert.ok(to);
    assert.equal(typeof to, "object");
    var keys = Object.getOwnPropertyNames(from);
    keys.forEach(function(key) {
      if (to[key])
        return;
      var value = Object.getOwnPropertyDescriptor(from, key);
      Object.defineProperty(to, key, value);
    });
    return to;
  }
  function Writer(options) {
    options = merge(DEFAULT_OPTS, options || {});
    this._buf = Buffer2.alloc(options.size || 1024);
    this._size = this._buf.length;
    this._offset = 0;
    this._options = options;
    this._seq = [];
  }
  Object.defineProperty(Writer.prototype, "buffer", {
    get: function() {
      if (this._seq.length)
        throw newInvalidAsn1Error(this._seq.length + " unended sequence(s)");
      return this._buf.slice(0, this._offset);
    }
  });
  Writer.prototype.writeByte = function(b) {
    if (typeof b !== "number")
      throw new TypeError("argument must be a Number");
    this._ensure(1);
    this._buf[this._offset++] = b;
  };
  Writer.prototype.writeInt = function(i, tag) {
    if (typeof i !== "number")
      throw new TypeError("argument must be a Number");
    if (typeof tag !== "number")
      tag = ASN1.Integer;
    var sz = 4;
    while (((i & 4286578688) === 0 || (i & 4286578688) === 4286578688 >> 0) && sz > 1) {
      sz--;
      i <<= 8;
    }
    if (sz > 4)
      throw newInvalidAsn1Error("BER ints cannot be > 0xffffffff");
    this._ensure(2 + sz);
    this._buf[this._offset++] = tag;
    this._buf[this._offset++] = sz;
    while (sz-- > 0) {
      this._buf[this._offset++] = (i & 4278190080) >>> 24;
      i <<= 8;
    }
  };
  Writer.prototype.writeNull = function() {
    this.writeByte(ASN1.Null);
    this.writeByte(0);
  };
  Writer.prototype.writeEnumeration = function(i, tag) {
    if (typeof i !== "number")
      throw new TypeError("argument must be a Number");
    if (typeof tag !== "number")
      tag = ASN1.Enumeration;
    return this.writeInt(i, tag);
  };
  Writer.prototype.writeBoolean = function(b, tag) {
    if (typeof b !== "boolean")
      throw new TypeError("argument must be a Boolean");
    if (typeof tag !== "number")
      tag = ASN1.Boolean;
    this._ensure(3);
    this._buf[this._offset++] = tag;
    this._buf[this._offset++] = 1;
    this._buf[this._offset++] = b ? 255 : 0;
  };
  Writer.prototype.writeString = function(s, tag) {
    if (typeof s !== "string")
      throw new TypeError("argument must be a string (was: " + typeof s + ")");
    if (typeof tag !== "number")
      tag = ASN1.OctetString;
    var len = Buffer2.byteLength(s);
    this.writeByte(tag);
    this.writeLength(len);
    if (len) {
      this._ensure(len);
      this._buf.write(s, this._offset);
      this._offset += len;
    }
  };
  Writer.prototype.writeBuffer = function(buf, tag) {
    if (typeof tag !== "number")
      throw new TypeError("tag must be a number");
    if (!Buffer2.isBuffer(buf))
      throw new TypeError("argument must be a buffer");
    this.writeByte(tag);
    this.writeLength(buf.length);
    this._ensure(buf.length);
    buf.copy(this._buf, this._offset, 0, buf.length);
    this._offset += buf.length;
  };
  Writer.prototype.writeStringArray = function(strings) {
    if (!strings instanceof Array)
      throw new TypeError("argument must be an Array[String]");
    var self2 = this;
    strings.forEach(function(s) {
      self2.writeString(s);
    });
  };
  Writer.prototype.writeOID = function(s, tag) {
    if (typeof s !== "string")
      throw new TypeError("argument must be a string");
    if (typeof tag !== "number")
      tag = ASN1.OID;
    if (!/^([0-9]+\.){3,}[0-9]+$/.test(s))
      throw new Error("argument is not a valid OID string");
    function encodeOctet(bytes, octet) {
      if (octet < 128) {
        bytes.push(octet);
      } else if (octet < 16384) {
        bytes.push(octet >>> 7 | 128);
        bytes.push(octet & 127);
      } else if (octet < 2097152) {
        bytes.push(octet >>> 14 | 128);
        bytes.push((octet >>> 7 | 128) & 255);
        bytes.push(octet & 127);
      } else if (octet < 268435456) {
        bytes.push(octet >>> 21 | 128);
        bytes.push((octet >>> 14 | 128) & 255);
        bytes.push((octet >>> 7 | 128) & 255);
        bytes.push(octet & 127);
      } else {
        bytes.push((octet >>> 28 | 128) & 255);
        bytes.push((octet >>> 21 | 128) & 255);
        bytes.push((octet >>> 14 | 128) & 255);
        bytes.push((octet >>> 7 | 128) & 255);
        bytes.push(octet & 127);
      }
    }
    var tmp = s.split(".");
    var bytes = [];
    bytes.push(parseInt(tmp[0], 10) * 40 + parseInt(tmp[1], 10));
    tmp.slice(2).forEach(function(b) {
      encodeOctet(bytes, parseInt(b, 10));
    });
    var self2 = this;
    this._ensure(2 + bytes.length);
    this.writeByte(tag);
    this.writeLength(bytes.length);
    bytes.forEach(function(b) {
      self2.writeByte(b);
    });
  };
  Writer.prototype.writeLength = function(len) {
    if (typeof len !== "number")
      throw new TypeError("argument must be a Number");
    this._ensure(4);
    if (len <= 127) {
      this._buf[this._offset++] = len;
    } else if (len <= 255) {
      this._buf[this._offset++] = 129;
      this._buf[this._offset++] = len;
    } else if (len <= 65535) {
      this._buf[this._offset++] = 130;
      this._buf[this._offset++] = len >> 8;
      this._buf[this._offset++] = len;
    } else if (len <= 16777215) {
      this._buf[this._offset++] = 131;
      this._buf[this._offset++] = len >> 16;
      this._buf[this._offset++] = len >> 8;
      this._buf[this._offset++] = len;
    } else {
      throw newInvalidAsn1Error("Length too long (> 4 bytes)");
    }
  };
  Writer.prototype.startSequence = function(tag) {
    if (typeof tag !== "number")
      tag = ASN1.Sequence | ASN1.Constructor;
    this.writeByte(tag);
    this._seq.push(this._offset);
    this._ensure(3);
    this._offset += 3;
  };
  Writer.prototype.endSequence = function() {
    var seq = this._seq.pop();
    var start = seq + 3;
    var len = this._offset - start;
    if (len <= 127) {
      this._shift(start, len, -2);
      this._buf[seq] = len;
    } else if (len <= 255) {
      this._shift(start, len, -1);
      this._buf[seq] = 129;
      this._buf[seq + 1] = len;
    } else if (len <= 65535) {
      this._buf[seq] = 130;
      this._buf[seq + 1] = len >> 8;
      this._buf[seq + 2] = len;
    } else if (len <= 16777215) {
      this._shift(start, len, 1);
      this._buf[seq] = 131;
      this._buf[seq + 1] = len >> 16;
      this._buf[seq + 2] = len >> 8;
      this._buf[seq + 3] = len;
    } else {
      throw newInvalidAsn1Error("Sequence too long");
    }
  };
  Writer.prototype._shift = function(start, len, shift) {
    assert.ok(start !== undefined);
    assert.ok(len !== undefined);
    assert.ok(shift);
    this._buf.copy(this._buf, start + shift, start, start + len);
    this._offset += shift;
  };
  Writer.prototype._ensure = function(len) {
    assert.ok(len);
    if (this._size - this._offset < len) {
      var sz = this._size * this._options.growthFactor;
      if (sz - this._offset < len)
        sz += len;
      var buf = Buffer2.alloc(sz);
      this._buf.copy(buf, 0, 0, this._offset);
      this._buf = buf;
      this._size = sz;
    }
  };
  module.exports = Writer;
});

// node_modules/asn1/lib/ber/index.js
var require_ber = __commonJS(function(exports, module) {
  var errors = require_errors();
  var types = require_types();
  var Reader = require_reader();
  var Writer = require_writer();
  module.exports = {
    Reader,
    Writer
  };
  for (t in types) {
    if (types.hasOwnProperty(t))
      module.exports[t] = types[t];
  }
  var t;
  for (e in errors) {
    if (errors.hasOwnProperty(e))
      module.exports[e] = errors[e];
  }
  var e;
});

// node_modules/asn1/lib/index.js
var require_lib = __commonJS(function(exports, module) {
  var Ber = require_ber();
  module.exports = {
    Ber,
    BerReader: Ber.Reader,
    BerWriter: Ber.Writer
  };
});

// node_modules/tweetnacl/nacl-fast.js
var require_nacl_fast = __commonJS(function(exports, module) {
  (function(nacl) {
    "use strict";
    var gf = function(init) {
      var i, r = new Float64Array(16);
      if (init)
        for (i = 0;i < init.length; i++)
          r[i] = init[i];
      return r;
    };
    var randombytes = function() {
      throw new Error("no PRNG");
    };
    var _0 = new Uint8Array(16);
    var _9 = new Uint8Array(32);
    _9[0] = 9;
    var gf0 = gf(), gf1 = gf([1]), _121665 = gf([56129, 1]), D = gf([30883, 4953, 19914, 30187, 55467, 16705, 2637, 112, 59544, 30585, 16505, 36039, 65139, 11119, 27886, 20995]), D2 = gf([61785, 9906, 39828, 60374, 45398, 33411, 5274, 224, 53552, 61171, 33010, 6542, 64743, 22239, 55772, 9222]), X = gf([54554, 36645, 11616, 51542, 42930, 38181, 51040, 26924, 56412, 64982, 57905, 49316, 21502, 52590, 14035, 8553]), Y = gf([26200, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214, 26214]), I = gf([41136, 18958, 6951, 50414, 58488, 44335, 6150, 12099, 55207, 15867, 153, 11085, 57099, 20417, 9344, 11139]);
    function ts64(x, i, h, l) {
      x[i] = h >> 24 & 255;
      x[i + 1] = h >> 16 & 255;
      x[i + 2] = h >> 8 & 255;
      x[i + 3] = h & 255;
      x[i + 4] = l >> 24 & 255;
      x[i + 5] = l >> 16 & 255;
      x[i + 6] = l >> 8 & 255;
      x[i + 7] = l & 255;
    }
    function vn(x, xi, y, yi, n) {
      var i, d = 0;
      for (i = 0;i < n; i++)
        d |= x[xi + i] ^ y[yi + i];
      return (1 & d - 1 >>> 8) - 1;
    }
    function crypto_verify_16(x, xi, y, yi) {
      return vn(x, xi, y, yi, 16);
    }
    function crypto_verify_32(x, xi, y, yi) {
      return vn(x, xi, y, yi, 32);
    }
    function core_salsa20(o, p, k, c) {
      var j0 = c[0] & 255 | (c[1] & 255) << 8 | (c[2] & 255) << 16 | (c[3] & 255) << 24, j1 = k[0] & 255 | (k[1] & 255) << 8 | (k[2] & 255) << 16 | (k[3] & 255) << 24, j2 = k[4] & 255 | (k[5] & 255) << 8 | (k[6] & 255) << 16 | (k[7] & 255) << 24, j3 = k[8] & 255 | (k[9] & 255) << 8 | (k[10] & 255) << 16 | (k[11] & 255) << 24, j4 = k[12] & 255 | (k[13] & 255) << 8 | (k[14] & 255) << 16 | (k[15] & 255) << 24, j5 = c[4] & 255 | (c[5] & 255) << 8 | (c[6] & 255) << 16 | (c[7] & 255) << 24, j6 = p[0] & 255 | (p[1] & 255) << 8 | (p[2] & 255) << 16 | (p[3] & 255) << 24, j7 = p[4] & 255 | (p[5] & 255) << 8 | (p[6] & 255) << 16 | (p[7] & 255) << 24, j8 = p[8] & 255 | (p[9] & 255) << 8 | (p[10] & 255) << 16 | (p[11] & 255) << 24, j9 = p[12] & 255 | (p[13] & 255) << 8 | (p[14] & 255) << 16 | (p[15] & 255) << 24, j10 = c[8] & 255 | (c[9] & 255) << 8 | (c[10] & 255) << 16 | (c[11] & 255) << 24, j11 = k[16] & 255 | (k[17] & 255) << 8 | (k[18] & 255) << 16 | (k[19] & 255) << 24, j12 = k[20] & 255 | (k[21] & 255) << 8 | (k[22] & 255) << 16 | (k[23] & 255) << 24, j13 = k[24] & 255 | (k[25] & 255) << 8 | (k[26] & 255) << 16 | (k[27] & 255) << 24, j14 = k[28] & 255 | (k[29] & 255) << 8 | (k[30] & 255) << 16 | (k[31] & 255) << 24, j15 = c[12] & 255 | (c[13] & 255) << 8 | (c[14] & 255) << 16 | (c[15] & 255) << 24;
      var x0 = j0, x1 = j1, x2 = j2, x3 = j3, x4 = j4, x5 = j5, x6 = j6, x7 = j7, x8 = j8, x9 = j9, x10 = j10, x11 = j11, x12 = j12, x13 = j13, x14 = j14, x15 = j15, u;
      for (var i = 0;i < 20; i += 2) {
        u = x0 + x12 | 0;
        x4 ^= u << 7 | u >>> 32 - 7;
        u = x4 + x0 | 0;
        x8 ^= u << 9 | u >>> 32 - 9;
        u = x8 + x4 | 0;
        x12 ^= u << 13 | u >>> 32 - 13;
        u = x12 + x8 | 0;
        x0 ^= u << 18 | u >>> 32 - 18;
        u = x5 + x1 | 0;
        x9 ^= u << 7 | u >>> 32 - 7;
        u = x9 + x5 | 0;
        x13 ^= u << 9 | u >>> 32 - 9;
        u = x13 + x9 | 0;
        x1 ^= u << 13 | u >>> 32 - 13;
        u = x1 + x13 | 0;
        x5 ^= u << 18 | u >>> 32 - 18;
        u = x10 + x6 | 0;
        x14 ^= u << 7 | u >>> 32 - 7;
        u = x14 + x10 | 0;
        x2 ^= u << 9 | u >>> 32 - 9;
        u = x2 + x14 | 0;
        x6 ^= u << 13 | u >>> 32 - 13;
        u = x6 + x2 | 0;
        x10 ^= u << 18 | u >>> 32 - 18;
        u = x15 + x11 | 0;
        x3 ^= u << 7 | u >>> 32 - 7;
        u = x3 + x15 | 0;
        x7 ^= u << 9 | u >>> 32 - 9;
        u = x7 + x3 | 0;
        x11 ^= u << 13 | u >>> 32 - 13;
        u = x11 + x7 | 0;
        x15 ^= u << 18 | u >>> 32 - 18;
        u = x0 + x3 | 0;
        x1 ^= u << 7 | u >>> 32 - 7;
        u = x1 + x0 | 0;
        x2 ^= u << 9 | u >>> 32 - 9;
        u = x2 + x1 | 0;
        x3 ^= u << 13 | u >>> 32 - 13;
        u = x3 + x2 | 0;
        x0 ^= u << 18 | u >>> 32 - 18;
        u = x5 + x4 | 0;
        x6 ^= u << 7 | u >>> 32 - 7;
        u = x6 + x5 | 0;
        x7 ^= u << 9 | u >>> 32 - 9;
        u = x7 + x6 | 0;
        x4 ^= u << 13 | u >>> 32 - 13;
        u = x4 + x7 | 0;
        x5 ^= u << 18 | u >>> 32 - 18;
        u = x10 + x9 | 0;
        x11 ^= u << 7 | u >>> 32 - 7;
        u = x11 + x10 | 0;
        x8 ^= u << 9 | u >>> 32 - 9;
        u = x8 + x11 | 0;
        x9 ^= u << 13 | u >>> 32 - 13;
        u = x9 + x8 | 0;
        x10 ^= u << 18 | u >>> 32 - 18;
        u = x15 + x14 | 0;
        x12 ^= u << 7 | u >>> 32 - 7;
        u = x12 + x15 | 0;
        x13 ^= u << 9 | u >>> 32 - 9;
        u = x13 + x12 | 0;
        x14 ^= u << 13 | u >>> 32 - 13;
        u = x14 + x13 | 0;
        x15 ^= u << 18 | u >>> 32 - 18;
      }
      x0 = x0 + j0 | 0;
      x1 = x1 + j1 | 0;
      x2 = x2 + j2 | 0;
      x3 = x3 + j3 | 0;
      x4 = x4 + j4 | 0;
      x5 = x5 + j5 | 0;
      x6 = x6 + j6 | 0;
      x7 = x7 + j7 | 0;
      x8 = x8 + j8 | 0;
      x9 = x9 + j9 | 0;
      x10 = x10 + j10 | 0;
      x11 = x11 + j11 | 0;
      x12 = x12 + j12 | 0;
      x13 = x13 + j13 | 0;
      x14 = x14 + j14 | 0;
      x15 = x15 + j15 | 0;
      o[0] = x0 >>> 0 & 255;
      o[1] = x0 >>> 8 & 255;
      o[2] = x0 >>> 16 & 255;
      o[3] = x0 >>> 24 & 255;
      o[4] = x1 >>> 0 & 255;
      o[5] = x1 >>> 8 & 255;
      o[6] = x1 >>> 16 & 255;
      o[7] = x1 >>> 24 & 255;
      o[8] = x2 >>> 0 & 255;
      o[9] = x2 >>> 8 & 255;
      o[10] = x2 >>> 16 & 255;
      o[11] = x2 >>> 24 & 255;
      o[12] = x3 >>> 0 & 255;
      o[13] = x3 >>> 8 & 255;
      o[14] = x3 >>> 16 & 255;
      o[15] = x3 >>> 24 & 255;
      o[16] = x4 >>> 0 & 255;
      o[17] = x4 >>> 8 & 255;
      o[18] = x4 >>> 16 & 255;
      o[19] = x4 >>> 24 & 255;
      o[20] = x5 >>> 0 & 255;
      o[21] = x5 >>> 8 & 255;
      o[22] = x5 >>> 16 & 255;
      o[23] = x5 >>> 24 & 255;
      o[24] = x6 >>> 0 & 255;
      o[25] = x6 >>> 8 & 255;
      o[26] = x6 >>> 16 & 255;
      o[27] = x6 >>> 24 & 255;
      o[28] = x7 >>> 0 & 255;
      o[29] = x7 >>> 8 & 255;
      o[30] = x7 >>> 16 & 255;
      o[31] = x7 >>> 24 & 255;
      o[32] = x8 >>> 0 & 255;
      o[33] = x8 >>> 8 & 255;
      o[34] = x8 >>> 16 & 255;
      o[35] = x8 >>> 24 & 255;
      o[36] = x9 >>> 0 & 255;
      o[37] = x9 >>> 8 & 255;
      o[38] = x9 >>> 16 & 255;
      o[39] = x9 >>> 24 & 255;
      o[40] = x10 >>> 0 & 255;
      o[41] = x10 >>> 8 & 255;
      o[42] = x10 >>> 16 & 255;
      o[43] = x10 >>> 24 & 255;
      o[44] = x11 >>> 0 & 255;
      o[45] = x11 >>> 8 & 255;
      o[46] = x11 >>> 16 & 255;
      o[47] = x11 >>> 24 & 255;
      o[48] = x12 >>> 0 & 255;
      o[49] = x12 >>> 8 & 255;
      o[50] = x12 >>> 16 & 255;
      o[51] = x12 >>> 24 & 255;
      o[52] = x13 >>> 0 & 255;
      o[53] = x13 >>> 8 & 255;
      o[54] = x13 >>> 16 & 255;
      o[55] = x13 >>> 24 & 255;
      o[56] = x14 >>> 0 & 255;
      o[57] = x14 >>> 8 & 255;
      o[58] = x14 >>> 16 & 255;
      o[59] = x14 >>> 24 & 255;
      o[60] = x15 >>> 0 & 255;
      o[61] = x15 >>> 8 & 255;
      o[62] = x15 >>> 16 & 255;
      o[63] = x15 >>> 24 & 255;
    }
    function core_hsalsa20(o, p, k, c) {
      var j0 = c[0] & 255 | (c[1] & 255) << 8 | (c[2] & 255) << 16 | (c[3] & 255) << 24, j1 = k[0] & 255 | (k[1] & 255) << 8 | (k[2] & 255) << 16 | (k[3] & 255) << 24, j2 = k[4] & 255 | (k[5] & 255) << 8 | (k[6] & 255) << 16 | (k[7] & 255) << 24, j3 = k[8] & 255 | (k[9] & 255) << 8 | (k[10] & 255) << 16 | (k[11] & 255) << 24, j4 = k[12] & 255 | (k[13] & 255) << 8 | (k[14] & 255) << 16 | (k[15] & 255) << 24, j5 = c[4] & 255 | (c[5] & 255) << 8 | (c[6] & 255) << 16 | (c[7] & 255) << 24, j6 = p[0] & 255 | (p[1] & 255) << 8 | (p[2] & 255) << 16 | (p[3] & 255) << 24, j7 = p[4] & 255 | (p[5] & 255) << 8 | (p[6] & 255) << 16 | (p[7] & 255) << 24, j8 = p[8] & 255 | (p[9] & 255) << 8 | (p[10] & 255) << 16 | (p[11] & 255) << 24, j9 = p[12] & 255 | (p[13] & 255) << 8 | (p[14] & 255) << 16 | (p[15] & 255) << 24, j10 = c[8] & 255 | (c[9] & 255) << 8 | (c[10] & 255) << 16 | (c[11] & 255) << 24, j11 = k[16] & 255 | (k[17] & 255) << 8 | (k[18] & 255) << 16 | (k[19] & 255) << 24, j12 = k[20] & 255 | (k[21] & 255) << 8 | (k[22] & 255) << 16 | (k[23] & 255) << 24, j13 = k[24] & 255 | (k[25] & 255) << 8 | (k[26] & 255) << 16 | (k[27] & 255) << 24, j14 = k[28] & 255 | (k[29] & 255) << 8 | (k[30] & 255) << 16 | (k[31] & 255) << 24, j15 = c[12] & 255 | (c[13] & 255) << 8 | (c[14] & 255) << 16 | (c[15] & 255) << 24;
      var x0 = j0, x1 = j1, x2 = j2, x3 = j3, x4 = j4, x5 = j5, x6 = j6, x7 = j7, x8 = j8, x9 = j9, x10 = j10, x11 = j11, x12 = j12, x13 = j13, x14 = j14, x15 = j15, u;
      for (var i = 0;i < 20; i += 2) {
        u = x0 + x12 | 0;
        x4 ^= u << 7 | u >>> 32 - 7;
        u = x4 + x0 | 0;
        x8 ^= u << 9 | u >>> 32 - 9;
        u = x8 + x4 | 0;
        x12 ^= u << 13 | u >>> 32 - 13;
        u = x12 + x8 | 0;
        x0 ^= u << 18 | u >>> 32 - 18;
        u = x5 + x1 | 0;
        x9 ^= u << 7 | u >>> 32 - 7;
        u = x9 + x5 | 0;
        x13 ^= u << 9 | u >>> 32 - 9;
        u = x13 + x9 | 0;
        x1 ^= u << 13 | u >>> 32 - 13;
        u = x1 + x13 | 0;
        x5 ^= u << 18 | u >>> 32 - 18;
        u = x10 + x6 | 0;
        x14 ^= u << 7 | u >>> 32 - 7;
        u = x14 + x10 | 0;
        x2 ^= u << 9 | u >>> 32 - 9;
        u = x2 + x14 | 0;
        x6 ^= u << 13 | u >>> 32 - 13;
        u = x6 + x2 | 0;
        x10 ^= u << 18 | u >>> 32 - 18;
        u = x15 + x11 | 0;
        x3 ^= u << 7 | u >>> 32 - 7;
        u = x3 + x15 | 0;
        x7 ^= u << 9 | u >>> 32 - 9;
        u = x7 + x3 | 0;
        x11 ^= u << 13 | u >>> 32 - 13;
        u = x11 + x7 | 0;
        x15 ^= u << 18 | u >>> 32 - 18;
        u = x0 + x3 | 0;
        x1 ^= u << 7 | u >>> 32 - 7;
        u = x1 + x0 | 0;
        x2 ^= u << 9 | u >>> 32 - 9;
        u = x2 + x1 | 0;
        x3 ^= u << 13 | u >>> 32 - 13;
        u = x3 + x2 | 0;
        x0 ^= u << 18 | u >>> 32 - 18;
        u = x5 + x4 | 0;
        x6 ^= u << 7 | u >>> 32 - 7;
        u = x6 + x5 | 0;
        x7 ^= u << 9 | u >>> 32 - 9;
        u = x7 + x6 | 0;
        x4 ^= u << 13 | u >>> 32 - 13;
        u = x4 + x7 | 0;
        x5 ^= u << 18 | u >>> 32 - 18;
        u = x10 + x9 | 0;
        x11 ^= u << 7 | u >>> 32 - 7;
        u = x11 + x10 | 0;
        x8 ^= u << 9 | u >>> 32 - 9;
        u = x8 + x11 | 0;
        x9 ^= u << 13 | u >>> 32 - 13;
        u = x9 + x8 | 0;
        x10 ^= u << 18 | u >>> 32 - 18;
        u = x15 + x14 | 0;
        x12 ^= u << 7 | u >>> 32 - 7;
        u = x12 + x15 | 0;
        x13 ^= u << 9 | u >>> 32 - 9;
        u = x13 + x12 | 0;
        x14 ^= u << 13 | u >>> 32 - 13;
        u = x14 + x13 | 0;
        x15 ^= u << 18 | u >>> 32 - 18;
      }
      o[0] = x0 >>> 0 & 255;
      o[1] = x0 >>> 8 & 255;
      o[2] = x0 >>> 16 & 255;
      o[3] = x0 >>> 24 & 255;
      o[4] = x5 >>> 0 & 255;
      o[5] = x5 >>> 8 & 255;
      o[6] = x5 >>> 16 & 255;
      o[7] = x5 >>> 24 & 255;
      o[8] = x10 >>> 0 & 255;
      o[9] = x10 >>> 8 & 255;
      o[10] = x10 >>> 16 & 255;
      o[11] = x10 >>> 24 & 255;
      o[12] = x15 >>> 0 & 255;
      o[13] = x15 >>> 8 & 255;
      o[14] = x15 >>> 16 & 255;
      o[15] = x15 >>> 24 & 255;
      o[16] = x6 >>> 0 & 255;
      o[17] = x6 >>> 8 & 255;
      o[18] = x6 >>> 16 & 255;
      o[19] = x6 >>> 24 & 255;
      o[20] = x7 >>> 0 & 255;
      o[21] = x7 >>> 8 & 255;
      o[22] = x7 >>> 16 & 255;
      o[23] = x7 >>> 24 & 255;
      o[24] = x8 >>> 0 & 255;
      o[25] = x8 >>> 8 & 255;
      o[26] = x8 >>> 16 & 255;
      o[27] = x8 >>> 24 & 255;
      o[28] = x9 >>> 0 & 255;
      o[29] = x9 >>> 8 & 255;
      o[30] = x9 >>> 16 & 255;
      o[31] = x9 >>> 24 & 255;
    }
    function crypto_core_salsa20(out, inp, k, c) {
      core_salsa20(out, inp, k, c);
    }
    function crypto_core_hsalsa20(out, inp, k, c) {
      core_hsalsa20(out, inp, k, c);
    }
    var sigma = new Uint8Array([101, 120, 112, 97, 110, 100, 32, 51, 50, 45, 98, 121, 116, 101, 32, 107]);
    function crypto_stream_salsa20_xor(c, cpos, m, mpos, b, n, k) {
      var z = new Uint8Array(16), x = new Uint8Array(64);
      var u, i;
      for (i = 0;i < 16; i++)
        z[i] = 0;
      for (i = 0;i < 8; i++)
        z[i] = n[i];
      while (b >= 64) {
        crypto_core_salsa20(x, z, k, sigma);
        for (i = 0;i < 64; i++)
          c[cpos + i] = m[mpos + i] ^ x[i];
        u = 1;
        for (i = 8;i < 16; i++) {
          u = u + (z[i] & 255) | 0;
          z[i] = u & 255;
          u >>>= 8;
        }
        b -= 64;
        cpos += 64;
        mpos += 64;
      }
      if (b > 0) {
        crypto_core_salsa20(x, z, k, sigma);
        for (i = 0;i < b; i++)
          c[cpos + i] = m[mpos + i] ^ x[i];
      }
      return 0;
    }
    function crypto_stream_salsa20(c, cpos, b, n, k) {
      var z = new Uint8Array(16), x = new Uint8Array(64);
      var u, i;
      for (i = 0;i < 16; i++)
        z[i] = 0;
      for (i = 0;i < 8; i++)
        z[i] = n[i];
      while (b >= 64) {
        crypto_core_salsa20(x, z, k, sigma);
        for (i = 0;i < 64; i++)
          c[cpos + i] = x[i];
        u = 1;
        for (i = 8;i < 16; i++) {
          u = u + (z[i] & 255) | 0;
          z[i] = u & 255;
          u >>>= 8;
        }
        b -= 64;
        cpos += 64;
      }
      if (b > 0) {
        crypto_core_salsa20(x, z, k, sigma);
        for (i = 0;i < b; i++)
          c[cpos + i] = x[i];
      }
      return 0;
    }
    function crypto_stream(c, cpos, d, n, k) {
      var s = new Uint8Array(32);
      crypto_core_hsalsa20(s, n, k, sigma);
      var sn = new Uint8Array(8);
      for (var i = 0;i < 8; i++)
        sn[i] = n[i + 16];
      return crypto_stream_salsa20(c, cpos, d, sn, s);
    }
    function crypto_stream_xor(c, cpos, m, mpos, d, n, k) {
      var s = new Uint8Array(32);
      crypto_core_hsalsa20(s, n, k, sigma);
      var sn = new Uint8Array(8);
      for (var i = 0;i < 8; i++)
        sn[i] = n[i + 16];
      return crypto_stream_salsa20_xor(c, cpos, m, mpos, d, sn, s);
    }
    var poly1305 = function(key) {
      this.buffer = new Uint8Array(16);
      this.r = new Uint16Array(10);
      this.h = new Uint16Array(10);
      this.pad = new Uint16Array(8);
      this.leftover = 0;
      this.fin = 0;
      var t0, t1, t2, t3, t4, t5, t6, t7;
      t0 = key[0] & 255 | (key[1] & 255) << 8;
      this.r[0] = t0 & 8191;
      t1 = key[2] & 255 | (key[3] & 255) << 8;
      this.r[1] = (t0 >>> 13 | t1 << 3) & 8191;
      t2 = key[4] & 255 | (key[5] & 255) << 8;
      this.r[2] = (t1 >>> 10 | t2 << 6) & 7939;
      t3 = key[6] & 255 | (key[7] & 255) << 8;
      this.r[3] = (t2 >>> 7 | t3 << 9) & 8191;
      t4 = key[8] & 255 | (key[9] & 255) << 8;
      this.r[4] = (t3 >>> 4 | t4 << 12) & 255;
      this.r[5] = t4 >>> 1 & 8190;
      t5 = key[10] & 255 | (key[11] & 255) << 8;
      this.r[6] = (t4 >>> 14 | t5 << 2) & 8191;
      t6 = key[12] & 255 | (key[13] & 255) << 8;
      this.r[7] = (t5 >>> 11 | t6 << 5) & 8065;
      t7 = key[14] & 255 | (key[15] & 255) << 8;
      this.r[8] = (t6 >>> 8 | t7 << 8) & 8191;
      this.r[9] = t7 >>> 5 & 127;
      this.pad[0] = key[16] & 255 | (key[17] & 255) << 8;
      this.pad[1] = key[18] & 255 | (key[19] & 255) << 8;
      this.pad[2] = key[20] & 255 | (key[21] & 255) << 8;
      this.pad[3] = key[22] & 255 | (key[23] & 255) << 8;
      this.pad[4] = key[24] & 255 | (key[25] & 255) << 8;
      this.pad[5] = key[26] & 255 | (key[27] & 255) << 8;
      this.pad[6] = key[28] & 255 | (key[29] & 255) << 8;
      this.pad[7] = key[30] & 255 | (key[31] & 255) << 8;
    };
    poly1305.prototype.blocks = function(m, mpos, bytes) {
      var hibit = this.fin ? 0 : 1 << 11;
      var t0, t1, t2, t3, t4, t5, t6, t7, c;
      var d0, d1, d2, d3, d4, d5, d6, d7, d8, d9;
      var h0 = this.h[0], h1 = this.h[1], h2 = this.h[2], h3 = this.h[3], h4 = this.h[4], h5 = this.h[5], h6 = this.h[6], h7 = this.h[7], h8 = this.h[8], h9 = this.h[9];
      var r0 = this.r[0], r1 = this.r[1], r2 = this.r[2], r3 = this.r[3], r4 = this.r[4], r5 = this.r[5], r6 = this.r[6], r7 = this.r[7], r8 = this.r[8], r9 = this.r[9];
      while (bytes >= 16) {
        t0 = m[mpos + 0] & 255 | (m[mpos + 1] & 255) << 8;
        h0 += t0 & 8191;
        t1 = m[mpos + 2] & 255 | (m[mpos + 3] & 255) << 8;
        h1 += (t0 >>> 13 | t1 << 3) & 8191;
        t2 = m[mpos + 4] & 255 | (m[mpos + 5] & 255) << 8;
        h2 += (t1 >>> 10 | t2 << 6) & 8191;
        t3 = m[mpos + 6] & 255 | (m[mpos + 7] & 255) << 8;
        h3 += (t2 >>> 7 | t3 << 9) & 8191;
        t4 = m[mpos + 8] & 255 | (m[mpos + 9] & 255) << 8;
        h4 += (t3 >>> 4 | t4 << 12) & 8191;
        h5 += t4 >>> 1 & 8191;
        t5 = m[mpos + 10] & 255 | (m[mpos + 11] & 255) << 8;
        h6 += (t4 >>> 14 | t5 << 2) & 8191;
        t6 = m[mpos + 12] & 255 | (m[mpos + 13] & 255) << 8;
        h7 += (t5 >>> 11 | t6 << 5) & 8191;
        t7 = m[mpos + 14] & 255 | (m[mpos + 15] & 255) << 8;
        h8 += (t6 >>> 8 | t7 << 8) & 8191;
        h9 += t7 >>> 5 | hibit;
        c = 0;
        d0 = c;
        d0 += h0 * r0;
        d0 += h1 * (5 * r9);
        d0 += h2 * (5 * r8);
        d0 += h3 * (5 * r7);
        d0 += h4 * (5 * r6);
        c = d0 >>> 13;
        d0 &= 8191;
        d0 += h5 * (5 * r5);
        d0 += h6 * (5 * r4);
        d0 += h7 * (5 * r3);
        d0 += h8 * (5 * r2);
        d0 += h9 * (5 * r1);
        c += d0 >>> 13;
        d0 &= 8191;
        d1 = c;
        d1 += h0 * r1;
        d1 += h1 * r0;
        d1 += h2 * (5 * r9);
        d1 += h3 * (5 * r8);
        d1 += h4 * (5 * r7);
        c = d1 >>> 13;
        d1 &= 8191;
        d1 += h5 * (5 * r6);
        d1 += h6 * (5 * r5);
        d1 += h7 * (5 * r4);
        d1 += h8 * (5 * r3);
        d1 += h9 * (5 * r2);
        c += d1 >>> 13;
        d1 &= 8191;
        d2 = c;
        d2 += h0 * r2;
        d2 += h1 * r1;
        d2 += h2 * r0;
        d2 += h3 * (5 * r9);
        d2 += h4 * (5 * r8);
        c = d2 >>> 13;
        d2 &= 8191;
        d2 += h5 * (5 * r7);
        d2 += h6 * (5 * r6);
        d2 += h7 * (5 * r5);
        d2 += h8 * (5 * r4);
        d2 += h9 * (5 * r3);
        c += d2 >>> 13;
        d2 &= 8191;
        d3 = c;
        d3 += h0 * r3;
        d3 += h1 * r2;
        d3 += h2 * r1;
        d3 += h3 * r0;
        d3 += h4 * (5 * r9);
        c = d3 >>> 13;
        d3 &= 8191;
        d3 += h5 * (5 * r8);
        d3 += h6 * (5 * r7);
        d3 += h7 * (5 * r6);
        d3 += h8 * (5 * r5);
        d3 += h9 * (5 * r4);
        c += d3 >>> 13;
        d3 &= 8191;
        d4 = c;
        d4 += h0 * r4;
        d4 += h1 * r3;
        d4 += h2 * r2;
        d4 += h3 * r1;
        d4 += h4 * r0;
        c = d4 >>> 13;
        d4 &= 8191;
        d4 += h5 * (5 * r9);
        d4 += h6 * (5 * r8);
        d4 += h7 * (5 * r7);
        d4 += h8 * (5 * r6);
        d4 += h9 * (5 * r5);
        c += d4 >>> 13;
        d4 &= 8191;
        d5 = c;
        d5 += h0 * r5;
        d5 += h1 * r4;
        d5 += h2 * r3;
        d5 += h3 * r2;
        d5 += h4 * r1;
        c = d5 >>> 13;
        d5 &= 8191;
        d5 += h5 * r0;
        d5 += h6 * (5 * r9);
        d5 += h7 * (5 * r8);
        d5 += h8 * (5 * r7);
        d5 += h9 * (5 * r6);
        c += d5 >>> 13;
        d5 &= 8191;
        d6 = c;
        d6 += h0 * r6;
        d6 += h1 * r5;
        d6 += h2 * r4;
        d6 += h3 * r3;
        d6 += h4 * r2;
        c = d6 >>> 13;
        d6 &= 8191;
        d6 += h5 * r1;
        d6 += h6 * r0;
        d6 += h7 * (5 * r9);
        d6 += h8 * (5 * r8);
        d6 += h9 * (5 * r7);
        c += d6 >>> 13;
        d6 &= 8191;
        d7 = c;
        d7 += h0 * r7;
        d7 += h1 * r6;
        d7 += h2 * r5;
        d7 += h3 * r4;
        d7 += h4 * r3;
        c = d7 >>> 13;
        d7 &= 8191;
        d7 += h5 * r2;
        d7 += h6 * r1;
        d7 += h7 * r0;
        d7 += h8 * (5 * r9);
        d7 += h9 * (5 * r8);
        c += d7 >>> 13;
        d7 &= 8191;
        d8 = c;
        d8 += h0 * r8;
        d8 += h1 * r7;
        d8 += h2 * r6;
        d8 += h3 * r5;
        d8 += h4 * r4;
        c = d8 >>> 13;
        d8 &= 8191;
        d8 += h5 * r3;
        d8 += h6 * r2;
        d8 += h7 * r1;
        d8 += h8 * r0;
        d8 += h9 * (5 * r9);
        c += d8 >>> 13;
        d8 &= 8191;
        d9 = c;
        d9 += h0 * r9;
        d9 += h1 * r8;
        d9 += h2 * r7;
        d9 += h3 * r6;
        d9 += h4 * r5;
        c = d9 >>> 13;
        d9 &= 8191;
        d9 += h5 * r4;
        d9 += h6 * r3;
        d9 += h7 * r2;
        d9 += h8 * r1;
        d9 += h9 * r0;
        c += d9 >>> 13;
        d9 &= 8191;
        c = (c << 2) + c | 0;
        c = c + d0 | 0;
        d0 = c & 8191;
        c = c >>> 13;
        d1 += c;
        h0 = d0;
        h1 = d1;
        h2 = d2;
        h3 = d3;
        h4 = d4;
        h5 = d5;
        h6 = d6;
        h7 = d7;
        h8 = d8;
        h9 = d9;
        mpos += 16;
        bytes -= 16;
      }
      this.h[0] = h0;
      this.h[1] = h1;
      this.h[2] = h2;
      this.h[3] = h3;
      this.h[4] = h4;
      this.h[5] = h5;
      this.h[6] = h6;
      this.h[7] = h7;
      this.h[8] = h8;
      this.h[9] = h9;
    };
    poly1305.prototype.finish = function(mac, macpos) {
      var g = new Uint16Array(10);
      var c, mask, f, i;
      if (this.leftover) {
        i = this.leftover;
        this.buffer[i++] = 1;
        for (;i < 16; i++)
          this.buffer[i] = 0;
        this.fin = 1;
        this.blocks(this.buffer, 0, 16);
      }
      c = this.h[1] >>> 13;
      this.h[1] &= 8191;
      for (i = 2;i < 10; i++) {
        this.h[i] += c;
        c = this.h[i] >>> 13;
        this.h[i] &= 8191;
      }
      this.h[0] += c * 5;
      c = this.h[0] >>> 13;
      this.h[0] &= 8191;
      this.h[1] += c;
      c = this.h[1] >>> 13;
      this.h[1] &= 8191;
      this.h[2] += c;
      g[0] = this.h[0] + 5;
      c = g[0] >>> 13;
      g[0] &= 8191;
      for (i = 1;i < 10; i++) {
        g[i] = this.h[i] + c;
        c = g[i] >>> 13;
        g[i] &= 8191;
      }
      g[9] -= 1 << 13;
      mask = (c ^ 1) - 1;
      for (i = 0;i < 10; i++)
        g[i] &= mask;
      mask = ~mask;
      for (i = 0;i < 10; i++)
        this.h[i] = this.h[i] & mask | g[i];
      this.h[0] = (this.h[0] | this.h[1] << 13) & 65535;
      this.h[1] = (this.h[1] >>> 3 | this.h[2] << 10) & 65535;
      this.h[2] = (this.h[2] >>> 6 | this.h[3] << 7) & 65535;
      this.h[3] = (this.h[3] >>> 9 | this.h[4] << 4) & 65535;
      this.h[4] = (this.h[4] >>> 12 | this.h[5] << 1 | this.h[6] << 14) & 65535;
      this.h[5] = (this.h[6] >>> 2 | this.h[7] << 11) & 65535;
      this.h[6] = (this.h[7] >>> 5 | this.h[8] << 8) & 65535;
      this.h[7] = (this.h[8] >>> 8 | this.h[9] << 5) & 65535;
      f = this.h[0] + this.pad[0];
      this.h[0] = f & 65535;
      for (i = 1;i < 8; i++) {
        f = (this.h[i] + this.pad[i] | 0) + (f >>> 16) | 0;
        this.h[i] = f & 65535;
      }
      mac[macpos + 0] = this.h[0] >>> 0 & 255;
      mac[macpos + 1] = this.h[0] >>> 8 & 255;
      mac[macpos + 2] = this.h[1] >>> 0 & 255;
      mac[macpos + 3] = this.h[1] >>> 8 & 255;
      mac[macpos + 4] = this.h[2] >>> 0 & 255;
      mac[macpos + 5] = this.h[2] >>> 8 & 255;
      mac[macpos + 6] = this.h[3] >>> 0 & 255;
      mac[macpos + 7] = this.h[3] >>> 8 & 255;
      mac[macpos + 8] = this.h[4] >>> 0 & 255;
      mac[macpos + 9] = this.h[4] >>> 8 & 255;
      mac[macpos + 10] = this.h[5] >>> 0 & 255;
      mac[macpos + 11] = this.h[5] >>> 8 & 255;
      mac[macpos + 12] = this.h[6] >>> 0 & 255;
      mac[macpos + 13] = this.h[6] >>> 8 & 255;
      mac[macpos + 14] = this.h[7] >>> 0 & 255;
      mac[macpos + 15] = this.h[7] >>> 8 & 255;
    };
    poly1305.prototype.update = function(m, mpos, bytes) {
      var i, want;
      if (this.leftover) {
        want = 16 - this.leftover;
        if (want > bytes)
          want = bytes;
        for (i = 0;i < want; i++)
          this.buffer[this.leftover + i] = m[mpos + i];
        bytes -= want;
        mpos += want;
        this.leftover += want;
        if (this.leftover < 16)
          return;
        this.blocks(this.buffer, 0, 16);
        this.leftover = 0;
      }
      if (bytes >= 16) {
        want = bytes - bytes % 16;
        this.blocks(m, mpos, want);
        mpos += want;
        bytes -= want;
      }
      if (bytes) {
        for (i = 0;i < bytes; i++)
          this.buffer[this.leftover + i] = m[mpos + i];
        this.leftover += bytes;
      }
    };
    function crypto_onetimeauth(out, outpos, m, mpos, n, k) {
      var s = new poly1305(k);
      s.update(m, mpos, n);
      s.finish(out, outpos);
      return 0;
    }
    function crypto_onetimeauth_verify(h, hpos, m, mpos, n, k) {
      var x = new Uint8Array(16);
      crypto_onetimeauth(x, 0, m, mpos, n, k);
      return crypto_verify_16(h, hpos, x, 0);
    }
    function crypto_secretbox(c, m, d, n, k) {
      var i;
      if (d < 32)
        return -1;
      crypto_stream_xor(c, 0, m, 0, d, n, k);
      crypto_onetimeauth(c, 16, c, 32, d - 32, c);
      for (i = 0;i < 16; i++)
        c[i] = 0;
      return 0;
    }
    function crypto_secretbox_open(m, c, d, n, k) {
      var i;
      var x = new Uint8Array(32);
      if (d < 32)
        return -1;
      crypto_stream(x, 0, 32, n, k);
      if (crypto_onetimeauth_verify(c, 16, c, 32, d - 32, x) !== 0)
        return -1;
      crypto_stream_xor(m, 0, c, 0, d, n, k);
      for (i = 0;i < 32; i++)
        m[i] = 0;
      return 0;
    }
    function set25519(r, a) {
      var i;
      for (i = 0;i < 16; i++)
        r[i] = a[i] | 0;
    }
    function car25519(o) {
      var i, v, c = 1;
      for (i = 0;i < 16; i++) {
        v = o[i] + c + 65535;
        c = Math.floor(v / 65536);
        o[i] = v - c * 65536;
      }
      o[0] += c - 1 + 37 * (c - 1);
    }
    function sel25519(p, q, b) {
      var t, c = ~(b - 1);
      for (var i = 0;i < 16; i++) {
        t = c & (p[i] ^ q[i]);
        p[i] ^= t;
        q[i] ^= t;
      }
    }
    function pack25519(o, n) {
      var i, j, b;
      var m = gf(), t = gf();
      for (i = 0;i < 16; i++)
        t[i] = n[i];
      car25519(t);
      car25519(t);
      car25519(t);
      for (j = 0;j < 2; j++) {
        m[0] = t[0] - 65517;
        for (i = 1;i < 15; i++) {
          m[i] = t[i] - 65535 - (m[i - 1] >> 16 & 1);
          m[i - 1] &= 65535;
        }
        m[15] = t[15] - 32767 - (m[14] >> 16 & 1);
        b = m[15] >> 16 & 1;
        m[14] &= 65535;
        sel25519(t, m, 1 - b);
      }
      for (i = 0;i < 16; i++) {
        o[2 * i] = t[i] & 255;
        o[2 * i + 1] = t[i] >> 8;
      }
    }
    function neq25519(a, b) {
      var c = new Uint8Array(32), d = new Uint8Array(32);
      pack25519(c, a);
      pack25519(d, b);
      return crypto_verify_32(c, 0, d, 0);
    }
    function par25519(a) {
      var d = new Uint8Array(32);
      pack25519(d, a);
      return d[0] & 1;
    }
    function unpack25519(o, n) {
      var i;
      for (i = 0;i < 16; i++)
        o[i] = n[2 * i] + (n[2 * i + 1] << 8);
      o[15] &= 32767;
    }
    function A(o, a, b) {
      for (var i = 0;i < 16; i++)
        o[i] = a[i] + b[i];
    }
    function Z(o, a, b) {
      for (var i = 0;i < 16; i++)
        o[i] = a[i] - b[i];
    }
    function M(o, a, b) {
      var v, c, t0 = 0, t1 = 0, t2 = 0, t3 = 0, t4 = 0, t5 = 0, t6 = 0, t7 = 0, t8 = 0, t9 = 0, t10 = 0, t11 = 0, t12 = 0, t13 = 0, t14 = 0, t15 = 0, t16 = 0, t17 = 0, t18 = 0, t19 = 0, t20 = 0, t21 = 0, t22 = 0, t23 = 0, t24 = 0, t25 = 0, t26 = 0, t27 = 0, t28 = 0, t29 = 0, t30 = 0, b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3], b4 = b[4], b5 = b[5], b6 = b[6], b7 = b[7], b8 = b[8], b9 = b[9], b10 = b[10], b11 = b[11], b12 = b[12], b13 = b[13], b14 = b[14], b15 = b[15];
      v = a[0];
      t0 += v * b0;
      t1 += v * b1;
      t2 += v * b2;
      t3 += v * b3;
      t4 += v * b4;
      t5 += v * b5;
      t6 += v * b6;
      t7 += v * b7;
      t8 += v * b8;
      t9 += v * b9;
      t10 += v * b10;
      t11 += v * b11;
      t12 += v * b12;
      t13 += v * b13;
      t14 += v * b14;
      t15 += v * b15;
      v = a[1];
      t1 += v * b0;
      t2 += v * b1;
      t3 += v * b2;
      t4 += v * b3;
      t5 += v * b4;
      t6 += v * b5;
      t7 += v * b6;
      t8 += v * b7;
      t9 += v * b8;
      t10 += v * b9;
      t11 += v * b10;
      t12 += v * b11;
      t13 += v * b12;
      t14 += v * b13;
      t15 += v * b14;
      t16 += v * b15;
      v = a[2];
      t2 += v * b0;
      t3 += v * b1;
      t4 += v * b2;
      t5 += v * b3;
      t6 += v * b4;
      t7 += v * b5;
      t8 += v * b6;
      t9 += v * b7;
      t10 += v * b8;
      t11 += v * b9;
      t12 += v * b10;
      t13 += v * b11;
      t14 += v * b12;
      t15 += v * b13;
      t16 += v * b14;
      t17 += v * b15;
      v = a[3];
      t3 += v * b0;
      t4 += v * b1;
      t5 += v * b2;
      t6 += v * b3;
      t7 += v * b4;
      t8 += v * b5;
      t9 += v * b6;
      t10 += v * b7;
      t11 += v * b8;
      t12 += v * b9;
      t13 += v * b10;
      t14 += v * b11;
      t15 += v * b12;
      t16 += v * b13;
      t17 += v * b14;
      t18 += v * b15;
      v = a[4];
      t4 += v * b0;
      t5 += v * b1;
      t6 += v * b2;
      t7 += v * b3;
      t8 += v * b4;
      t9 += v * b5;
      t10 += v * b6;
      t11 += v * b7;
      t12 += v * b8;
      t13 += v * b9;
      t14 += v * b10;
      t15 += v * b11;
      t16 += v * b12;
      t17 += v * b13;
      t18 += v * b14;
      t19 += v * b15;
      v = a[5];
      t5 += v * b0;
      t6 += v * b1;
      t7 += v * b2;
      t8 += v * b3;
      t9 += v * b4;
      t10 += v * b5;
      t11 += v * b6;
      t12 += v * b7;
      t13 += v * b8;
      t14 += v * b9;
      t15 += v * b10;
      t16 += v * b11;
      t17 += v * b12;
      t18 += v * b13;
      t19 += v * b14;
      t20 += v * b15;
      v = a[6];
      t6 += v * b0;
      t7 += v * b1;
      t8 += v * b2;
      t9 += v * b3;
      t10 += v * b4;
      t11 += v * b5;
      t12 += v * b6;
      t13 += v * b7;
      t14 += v * b8;
      t15 += v * b9;
      t16 += v * b10;
      t17 += v * b11;
      t18 += v * b12;
      t19 += v * b13;
      t20 += v * b14;
      t21 += v * b15;
      v = a[7];
      t7 += v * b0;
      t8 += v * b1;
      t9 += v * b2;
      t10 += v * b3;
      t11 += v * b4;
      t12 += v * b5;
      t13 += v * b6;
      t14 += v * b7;
      t15 += v * b8;
      t16 += v * b9;
      t17 += v * b10;
      t18 += v * b11;
      t19 += v * b12;
      t20 += v * b13;
      t21 += v * b14;
      t22 += v * b15;
      v = a[8];
      t8 += v * b0;
      t9 += v * b1;
      t10 += v * b2;
      t11 += v * b3;
      t12 += v * b4;
      t13 += v * b5;
      t14 += v * b6;
      t15 += v * b7;
      t16 += v * b8;
      t17 += v * b9;
      t18 += v * b10;
      t19 += v * b11;
      t20 += v * b12;
      t21 += v * b13;
      t22 += v * b14;
      t23 += v * b15;
      v = a[9];
      t9 += v * b0;
      t10 += v * b1;
      t11 += v * b2;
      t12 += v * b3;
      t13 += v * b4;
      t14 += v * b5;
      t15 += v * b6;
      t16 += v * b7;
      t17 += v * b8;
      t18 += v * b9;
      t19 += v * b10;
      t20 += v * b11;
      t21 += v * b12;
      t22 += v * b13;
      t23 += v * b14;
      t24 += v * b15;
      v = a[10];
      t10 += v * b0;
      t11 += v * b1;
      t12 += v * b2;
      t13 += v * b3;
      t14 += v * b4;
      t15 += v * b5;
      t16 += v * b6;
      t17 += v * b7;
      t18 += v * b8;
      t19 += v * b9;
      t20 += v * b10;
      t21 += v * b11;
      t22 += v * b12;
      t23 += v * b13;
      t24 += v * b14;
      t25 += v * b15;
      v = a[11];
      t11 += v * b0;
      t12 += v * b1;
      t13 += v * b2;
      t14 += v * b3;
      t15 += v * b4;
      t16 += v * b5;
      t17 += v * b6;
      t18 += v * b7;
      t19 += v * b8;
      t20 += v * b9;
      t21 += v * b10;
      t22 += v * b11;
      t23 += v * b12;
      t24 += v * b13;
      t25 += v * b14;
      t26 += v * b15;
      v = a[12];
      t12 += v * b0;
      t13 += v * b1;
      t14 += v * b2;
      t15 += v * b3;
      t16 += v * b4;
      t17 += v * b5;
      t18 += v * b6;
      t19 += v * b7;
      t20 += v * b8;
      t21 += v * b9;
      t22 += v * b10;
      t23 += v * b11;
      t24 += v * b12;
      t25 += v * b13;
      t26 += v * b14;
      t27 += v * b15;
      v = a[13];
      t13 += v * b0;
      t14 += v * b1;
      t15 += v * b2;
      t16 += v * b3;
      t17 += v * b4;
      t18 += v * b5;
      t19 += v * b6;
      t20 += v * b7;
      t21 += v * b8;
      t22 += v * b9;
      t23 += v * b10;
      t24 += v * b11;
      t25 += v * b12;
      t26 += v * b13;
      t27 += v * b14;
      t28 += v * b15;
      v = a[14];
      t14 += v * b0;
      t15 += v * b1;
      t16 += v * b2;
      t17 += v * b3;
      t18 += v * b4;
      t19 += v * b5;
      t20 += v * b6;
      t21 += v * b7;
      t22 += v * b8;
      t23 += v * b9;
      t24 += v * b10;
      t25 += v * b11;
      t26 += v * b12;
      t27 += v * b13;
      t28 += v * b14;
      t29 += v * b15;
      v = a[15];
      t15 += v * b0;
      t16 += v * b1;
      t17 += v * b2;
      t18 += v * b3;
      t19 += v * b4;
      t20 += v * b5;
      t21 += v * b6;
      t22 += v * b7;
      t23 += v * b8;
      t24 += v * b9;
      t25 += v * b10;
      t26 += v * b11;
      t27 += v * b12;
      t28 += v * b13;
      t29 += v * b14;
      t30 += v * b15;
      t0 += 38 * t16;
      t1 += 38 * t17;
      t2 += 38 * t18;
      t3 += 38 * t19;
      t4 += 38 * t20;
      t5 += 38 * t21;
      t6 += 38 * t22;
      t7 += 38 * t23;
      t8 += 38 * t24;
      t9 += 38 * t25;
      t10 += 38 * t26;
      t11 += 38 * t27;
      t12 += 38 * t28;
      t13 += 38 * t29;
      t14 += 38 * t30;
      c = 1;
      v = t0 + c + 65535;
      c = Math.floor(v / 65536);
      t0 = v - c * 65536;
      v = t1 + c + 65535;
      c = Math.floor(v / 65536);
      t1 = v - c * 65536;
      v = t2 + c + 65535;
      c = Math.floor(v / 65536);
      t2 = v - c * 65536;
      v = t3 + c + 65535;
      c = Math.floor(v / 65536);
      t3 = v - c * 65536;
      v = t4 + c + 65535;
      c = Math.floor(v / 65536);
      t4 = v - c * 65536;
      v = t5 + c + 65535;
      c = Math.floor(v / 65536);
      t5 = v - c * 65536;
      v = t6 + c + 65535;
      c = Math.floor(v / 65536);
      t6 = v - c * 65536;
      v = t7 + c + 65535;
      c = Math.floor(v / 65536);
      t7 = v - c * 65536;
      v = t8 + c + 65535;
      c = Math.floor(v / 65536);
      t8 = v - c * 65536;
      v = t9 + c + 65535;
      c = Math.floor(v / 65536);
      t9 = v - c * 65536;
      v = t10 + c + 65535;
      c = Math.floor(v / 65536);
      t10 = v - c * 65536;
      v = t11 + c + 65535;
      c = Math.floor(v / 65536);
      t11 = v - c * 65536;
      v = t12 + c + 65535;
      c = Math.floor(v / 65536);
      t12 = v - c * 65536;
      v = t13 + c + 65535;
      c = Math.floor(v / 65536);
      t13 = v - c * 65536;
      v = t14 + c + 65535;
      c = Math.floor(v / 65536);
      t14 = v - c * 65536;
      v = t15 + c + 65535;
      c = Math.floor(v / 65536);
      t15 = v - c * 65536;
      t0 += c - 1 + 37 * (c - 1);
      c = 1;
      v = t0 + c + 65535;
      c = Math.floor(v / 65536);
      t0 = v - c * 65536;
      v = t1 + c + 65535;
      c = Math.floor(v / 65536);
      t1 = v - c * 65536;
      v = t2 + c + 65535;
      c = Math.floor(v / 65536);
      t2 = v - c * 65536;
      v = t3 + c + 65535;
      c = Math.floor(v / 65536);
      t3 = v - c * 65536;
      v = t4 + c + 65535;
      c = Math.floor(v / 65536);
      t4 = v - c * 65536;
      v = t5 + c + 65535;
      c = Math.floor(v / 65536);
      t5 = v - c * 65536;
      v = t6 + c + 65535;
      c = Math.floor(v / 65536);
      t6 = v - c * 65536;
      v = t7 + c + 65535;
      c = Math.floor(v / 65536);
      t7 = v - c * 65536;
      v = t8 + c + 65535;
      c = Math.floor(v / 65536);
      t8 = v - c * 65536;
      v = t9 + c + 65535;
      c = Math.floor(v / 65536);
      t9 = v - c * 65536;
      v = t10 + c + 65535;
      c = Math.floor(v / 65536);
      t10 = v - c * 65536;
      v = t11 + c + 65535;
      c = Math.floor(v / 65536);
      t11 = v - c * 65536;
      v = t12 + c + 65535;
      c = Math.floor(v / 65536);
      t12 = v - c * 65536;
      v = t13 + c + 65535;
      c = Math.floor(v / 65536);
      t13 = v - c * 65536;
      v = t14 + c + 65535;
      c = Math.floor(v / 65536);
      t14 = v - c * 65536;
      v = t15 + c + 65535;
      c = Math.floor(v / 65536);
      t15 = v - c * 65536;
      t0 += c - 1 + 37 * (c - 1);
      o[0] = t0;
      o[1] = t1;
      o[2] = t2;
      o[3] = t3;
      o[4] = t4;
      o[5] = t5;
      o[6] = t6;
      o[7] = t7;
      o[8] = t8;
      o[9] = t9;
      o[10] = t10;
      o[11] = t11;
      o[12] = t12;
      o[13] = t13;
      o[14] = t14;
      o[15] = t15;
    }
    function S(o, a) {
      M(o, a, a);
    }
    function inv25519(o, i) {
      var c = gf();
      var a;
      for (a = 0;a < 16; a++)
        c[a] = i[a];
      for (a = 253;a >= 0; a--) {
        S(c, c);
        if (a !== 2 && a !== 4)
          M(c, c, i);
      }
      for (a = 0;a < 16; a++)
        o[a] = c[a];
    }
    function pow2523(o, i) {
      var c = gf();
      var a;
      for (a = 0;a < 16; a++)
        c[a] = i[a];
      for (a = 250;a >= 0; a--) {
        S(c, c);
        if (a !== 1)
          M(c, c, i);
      }
      for (a = 0;a < 16; a++)
        o[a] = c[a];
    }
    function crypto_scalarmult(q, n, p) {
      var z = new Uint8Array(32);
      var x = new Float64Array(80), r, i;
      var a = gf(), b = gf(), c = gf(), d = gf(), e = gf(), f = gf();
      for (i = 0;i < 31; i++)
        z[i] = n[i];
      z[31] = n[31] & 127 | 64;
      z[0] &= 248;
      unpack25519(x, p);
      for (i = 0;i < 16; i++) {
        b[i] = x[i];
        d[i] = a[i] = c[i] = 0;
      }
      a[0] = d[0] = 1;
      for (i = 254;i >= 0; --i) {
        r = z[i >>> 3] >>> (i & 7) & 1;
        sel25519(a, b, r);
        sel25519(c, d, r);
        A(e, a, c);
        Z(a, a, c);
        A(c, b, d);
        Z(b, b, d);
        S(d, e);
        S(f, a);
        M(a, c, a);
        M(c, b, e);
        A(e, a, c);
        Z(a, a, c);
        S(b, a);
        Z(c, d, f);
        M(a, c, _121665);
        A(a, a, d);
        M(c, c, a);
        M(a, d, f);
        M(d, b, x);
        S(b, e);
        sel25519(a, b, r);
        sel25519(c, d, r);
      }
      for (i = 0;i < 16; i++) {
        x[i + 16] = a[i];
        x[i + 32] = c[i];
        x[i + 48] = b[i];
        x[i + 64] = d[i];
      }
      var x32 = x.subarray(32);
      var x16 = x.subarray(16);
      inv25519(x32, x32);
      M(x16, x16, x32);
      pack25519(q, x16);
      return 0;
    }
    function crypto_scalarmult_base(q, n) {
      return crypto_scalarmult(q, n, _9);
    }
    function crypto_box_keypair(y, x) {
      randombytes(x, 32);
      return crypto_scalarmult_base(y, x);
    }
    function crypto_box_beforenm(k, y, x) {
      var s = new Uint8Array(32);
      crypto_scalarmult(s, x, y);
      return crypto_core_hsalsa20(k, _0, s, sigma);
    }
    var crypto_box_afternm = crypto_secretbox;
    var crypto_box_open_afternm = crypto_secretbox_open;
    function crypto_box(c, m, d, n, y, x) {
      var k = new Uint8Array(32);
      crypto_box_beforenm(k, y, x);
      return crypto_box_afternm(c, m, d, n, k);
    }
    function crypto_box_open(m, c, d, n, y, x) {
      var k = new Uint8Array(32);
      crypto_box_beforenm(k, y, x);
      return crypto_box_open_afternm(m, c, d, n, k);
    }
    var K = [
      1116352408,
      3609767458,
      1899447441,
      602891725,
      3049323471,
      3964484399,
      3921009573,
      2173295548,
      961987163,
      4081628472,
      1508970993,
      3053834265,
      2453635748,
      2937671579,
      2870763221,
      3664609560,
      3624381080,
      2734883394,
      310598401,
      1164996542,
      607225278,
      1323610764,
      1426881987,
      3590304994,
      1925078388,
      4068182383,
      2162078206,
      991336113,
      2614888103,
      633803317,
      3248222580,
      3479774868,
      3835390401,
      2666613458,
      4022224774,
      944711139,
      264347078,
      2341262773,
      604807628,
      2007800933,
      770255983,
      1495990901,
      1249150122,
      1856431235,
      1555081692,
      3175218132,
      1996064986,
      2198950837,
      2554220882,
      3999719339,
      2821834349,
      766784016,
      2952996808,
      2566594879,
      3210313671,
      3203337956,
      3336571891,
      1034457026,
      3584528711,
      2466948901,
      113926993,
      3758326383,
      338241895,
      168717936,
      666307205,
      1188179964,
      773529912,
      1546045734,
      1294757372,
      1522805485,
      1396182291,
      2643833823,
      1695183700,
      2343527390,
      1986661051,
      1014477480,
      2177026350,
      1206759142,
      2456956037,
      344077627,
      2730485921,
      1290863460,
      2820302411,
      3158454273,
      3259730800,
      3505952657,
      3345764771,
      106217008,
      3516065817,
      3606008344,
      3600352804,
      1432725776,
      4094571909,
      1467031594,
      275423344,
      851169720,
      430227734,
      3100823752,
      506948616,
      1363258195,
      659060556,
      3750685593,
      883997877,
      3785050280,
      958139571,
      3318307427,
      1322822218,
      3812723403,
      1537002063,
      2003034995,
      1747873779,
      3602036899,
      1955562222,
      1575990012,
      2024104815,
      1125592928,
      2227730452,
      2716904306,
      2361852424,
      442776044,
      2428436474,
      593698344,
      2756734187,
      3733110249,
      3204031479,
      2999351573,
      3329325298,
      3815920427,
      3391569614,
      3928383900,
      3515267271,
      566280711,
      3940187606,
      3454069534,
      4118630271,
      4000239992,
      116418474,
      1914138554,
      174292421,
      2731055270,
      289380356,
      3203993006,
      460393269,
      320620315,
      685471733,
      587496836,
      852142971,
      1086792851,
      1017036298,
      365543100,
      1126000580,
      2618297676,
      1288033470,
      3409855158,
      1501505948,
      4234509866,
      1607167915,
      987167468,
      1816402316,
      1246189591
    ];
    function crypto_hashblocks_hl(hh, hl, m, n) {
      var wh = new Int32Array(16), wl = new Int32Array(16), bh0, bh1, bh2, bh3, bh4, bh5, bh6, bh7, bl0, bl1, bl2, bl3, bl4, bl5, bl6, bl7, th, tl, i, j, h, l, a, b, c, d;
      var ah0 = hh[0], ah1 = hh[1], ah2 = hh[2], ah3 = hh[3], ah4 = hh[4], ah5 = hh[5], ah6 = hh[6], ah7 = hh[7], al0 = hl[0], al1 = hl[1], al2 = hl[2], al3 = hl[3], al4 = hl[4], al5 = hl[5], al6 = hl[6], al7 = hl[7];
      var pos = 0;
      while (n >= 128) {
        for (i = 0;i < 16; i++) {
          j = 8 * i + pos;
          wh[i] = m[j + 0] << 24 | m[j + 1] << 16 | m[j + 2] << 8 | m[j + 3];
          wl[i] = m[j + 4] << 24 | m[j + 5] << 16 | m[j + 6] << 8 | m[j + 7];
        }
        for (i = 0;i < 80; i++) {
          bh0 = ah0;
          bh1 = ah1;
          bh2 = ah2;
          bh3 = ah3;
          bh4 = ah4;
          bh5 = ah5;
          bh6 = ah6;
          bh7 = ah7;
          bl0 = al0;
          bl1 = al1;
          bl2 = al2;
          bl3 = al3;
          bl4 = al4;
          bl5 = al5;
          bl6 = al6;
          bl7 = al7;
          h = ah7;
          l = al7;
          a = l & 65535;
          b = l >>> 16;
          c = h & 65535;
          d = h >>> 16;
          h = (ah4 >>> 14 | al4 << 32 - 14) ^ (ah4 >>> 18 | al4 << 32 - 18) ^ (al4 >>> 41 - 32 | ah4 << 32 - (41 - 32));
          l = (al4 >>> 14 | ah4 << 32 - 14) ^ (al4 >>> 18 | ah4 << 32 - 18) ^ (ah4 >>> 41 - 32 | al4 << 32 - (41 - 32));
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          h = ah4 & ah5 ^ ~ah4 & ah6;
          l = al4 & al5 ^ ~al4 & al6;
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          h = K[i * 2];
          l = K[i * 2 + 1];
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          h = wh[i % 16];
          l = wl[i % 16];
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          b += a >>> 16;
          c += b >>> 16;
          d += c >>> 16;
          th = c & 65535 | d << 16;
          tl = a & 65535 | b << 16;
          h = th;
          l = tl;
          a = l & 65535;
          b = l >>> 16;
          c = h & 65535;
          d = h >>> 16;
          h = (ah0 >>> 28 | al0 << 32 - 28) ^ (al0 >>> 34 - 32 | ah0 << 32 - (34 - 32)) ^ (al0 >>> 39 - 32 | ah0 << 32 - (39 - 32));
          l = (al0 >>> 28 | ah0 << 32 - 28) ^ (ah0 >>> 34 - 32 | al0 << 32 - (34 - 32)) ^ (ah0 >>> 39 - 32 | al0 << 32 - (39 - 32));
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          h = ah0 & ah1 ^ ah0 & ah2 ^ ah1 & ah2;
          l = al0 & al1 ^ al0 & al2 ^ al1 & al2;
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          b += a >>> 16;
          c += b >>> 16;
          d += c >>> 16;
          bh7 = c & 65535 | d << 16;
          bl7 = a & 65535 | b << 16;
          h = bh3;
          l = bl3;
          a = l & 65535;
          b = l >>> 16;
          c = h & 65535;
          d = h >>> 16;
          h = th;
          l = tl;
          a += l & 65535;
          b += l >>> 16;
          c += h & 65535;
          d += h >>> 16;
          b += a >>> 16;
          c += b >>> 16;
          d += c >>> 16;
          bh3 = c & 65535 | d << 16;
          bl3 = a & 65535 | b << 16;
          ah1 = bh0;
          ah2 = bh1;
          ah3 = bh2;
          ah4 = bh3;
          ah5 = bh4;
          ah6 = bh5;
          ah7 = bh6;
          ah0 = bh7;
          al1 = bl0;
          al2 = bl1;
          al3 = bl2;
          al4 = bl3;
          al5 = bl4;
          al6 = bl5;
          al7 = bl6;
          al0 = bl7;
          if (i % 16 === 15) {
            for (j = 0;j < 16; j++) {
              h = wh[j];
              l = wl[j];
              a = l & 65535;
              b = l >>> 16;
              c = h & 65535;
              d = h >>> 16;
              h = wh[(j + 9) % 16];
              l = wl[(j + 9) % 16];
              a += l & 65535;
              b += l >>> 16;
              c += h & 65535;
              d += h >>> 16;
              th = wh[(j + 1) % 16];
              tl = wl[(j + 1) % 16];
              h = (th >>> 1 | tl << 32 - 1) ^ (th >>> 8 | tl << 32 - 8) ^ th >>> 7;
              l = (tl >>> 1 | th << 32 - 1) ^ (tl >>> 8 | th << 32 - 8) ^ (tl >>> 7 | th << 32 - 7);
              a += l & 65535;
              b += l >>> 16;
              c += h & 65535;
              d += h >>> 16;
              th = wh[(j + 14) % 16];
              tl = wl[(j + 14) % 16];
              h = (th >>> 19 | tl << 32 - 19) ^ (tl >>> 61 - 32 | th << 32 - (61 - 32)) ^ th >>> 6;
              l = (tl >>> 19 | th << 32 - 19) ^ (th >>> 61 - 32 | tl << 32 - (61 - 32)) ^ (tl >>> 6 | th << 32 - 6);
              a += l & 65535;
              b += l >>> 16;
              c += h & 65535;
              d += h >>> 16;
              b += a >>> 16;
              c += b >>> 16;
              d += c >>> 16;
              wh[j] = c & 65535 | d << 16;
              wl[j] = a & 65535 | b << 16;
            }
          }
        }
        h = ah0;
        l = al0;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[0];
        l = hl[0];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[0] = ah0 = c & 65535 | d << 16;
        hl[0] = al0 = a & 65535 | b << 16;
        h = ah1;
        l = al1;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[1];
        l = hl[1];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[1] = ah1 = c & 65535 | d << 16;
        hl[1] = al1 = a & 65535 | b << 16;
        h = ah2;
        l = al2;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[2];
        l = hl[2];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[2] = ah2 = c & 65535 | d << 16;
        hl[2] = al2 = a & 65535 | b << 16;
        h = ah3;
        l = al3;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[3];
        l = hl[3];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[3] = ah3 = c & 65535 | d << 16;
        hl[3] = al3 = a & 65535 | b << 16;
        h = ah4;
        l = al4;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[4];
        l = hl[4];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[4] = ah4 = c & 65535 | d << 16;
        hl[4] = al4 = a & 65535 | b << 16;
        h = ah5;
        l = al5;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[5];
        l = hl[5];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[5] = ah5 = c & 65535 | d << 16;
        hl[5] = al5 = a & 65535 | b << 16;
        h = ah6;
        l = al6;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[6];
        l = hl[6];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[6] = ah6 = c & 65535 | d << 16;
        hl[6] = al6 = a & 65535 | b << 16;
        h = ah7;
        l = al7;
        a = l & 65535;
        b = l >>> 16;
        c = h & 65535;
        d = h >>> 16;
        h = hh[7];
        l = hl[7];
        a += l & 65535;
        b += l >>> 16;
        c += h & 65535;
        d += h >>> 16;
        b += a >>> 16;
        c += b >>> 16;
        d += c >>> 16;
        hh[7] = ah7 = c & 65535 | d << 16;
        hl[7] = al7 = a & 65535 | b << 16;
        pos += 128;
        n -= 128;
      }
      return n;
    }
    function crypto_hash(out, m, n) {
      var hh = new Int32Array(8), hl = new Int32Array(8), x = new Uint8Array(256), i, b = n;
      hh[0] = 1779033703;
      hh[1] = 3144134277;
      hh[2] = 1013904242;
      hh[3] = 2773480762;
      hh[4] = 1359893119;
      hh[5] = 2600822924;
      hh[6] = 528734635;
      hh[7] = 1541459225;
      hl[0] = 4089235720;
      hl[1] = 2227873595;
      hl[2] = 4271175723;
      hl[3] = 1595750129;
      hl[4] = 2917565137;
      hl[5] = 725511199;
      hl[6] = 4215389547;
      hl[7] = 327033209;
      crypto_hashblocks_hl(hh, hl, m, n);
      n %= 128;
      for (i = 0;i < n; i++)
        x[i] = m[b - n + i];
      x[n] = 128;
      n = 256 - 128 * (n < 112 ? 1 : 0);
      x[n - 9] = 0;
      ts64(x, n - 8, b / 536870912 | 0, b << 3);
      crypto_hashblocks_hl(hh, hl, x, n);
      for (i = 0;i < 8; i++)
        ts64(out, 8 * i, hh[i], hl[i]);
      return 0;
    }
    function add(p, q) {
      var a = gf(), b = gf(), c = gf(), d = gf(), e = gf(), f = gf(), g = gf(), h = gf(), t = gf();
      Z(a, p[1], p[0]);
      Z(t, q[1], q[0]);
      M(a, a, t);
      A(b, p[0], p[1]);
      A(t, q[0], q[1]);
      M(b, b, t);
      M(c, p[3], q[3]);
      M(c, c, D2);
      M(d, p[2], q[2]);
      A(d, d, d);
      Z(e, b, a);
      Z(f, d, c);
      A(g, d, c);
      A(h, b, a);
      M(p[0], e, f);
      M(p[1], h, g);
      M(p[2], g, f);
      M(p[3], e, h);
    }
    function cswap(p, q, b) {
      var i;
      for (i = 0;i < 4; i++) {
        sel25519(p[i], q[i], b);
      }
    }
    function pack(r, p) {
      var tx = gf(), ty = gf(), zi = gf();
      inv25519(zi, p[2]);
      M(tx, p[0], zi);
      M(ty, p[1], zi);
      pack25519(r, ty);
      r[31] ^= par25519(tx) << 7;
    }
    function scalarmult(p, q, s) {
      var b, i;
      set25519(p[0], gf0);
      set25519(p[1], gf1);
      set25519(p[2], gf1);
      set25519(p[3], gf0);
      for (i = 255;i >= 0; --i) {
        b = s[i / 8 | 0] >> (i & 7) & 1;
        cswap(p, q, b);
        add(q, p);
        add(p, p);
        cswap(p, q, b);
      }
    }
    function scalarbase(p, s) {
      var q = [gf(), gf(), gf(), gf()];
      set25519(q[0], X);
      set25519(q[1], Y);
      set25519(q[2], gf1);
      M(q[3], X, Y);
      scalarmult(p, q, s);
    }
    function crypto_sign_keypair(pk, sk, seeded) {
      var d = new Uint8Array(64);
      var p = [gf(), gf(), gf(), gf()];
      var i;
      if (!seeded)
        randombytes(sk, 32);
      crypto_hash(d, sk, 32);
      d[0] &= 248;
      d[31] &= 127;
      d[31] |= 64;
      scalarbase(p, d);
      pack(pk, p);
      for (i = 0;i < 32; i++)
        sk[i + 32] = pk[i];
      return 0;
    }
    var L = new Float64Array([237, 211, 245, 92, 26, 99, 18, 88, 214, 156, 247, 162, 222, 249, 222, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16]);
    function modL(r, x) {
      var carry, i, j, k;
      for (i = 63;i >= 32; --i) {
        carry = 0;
        for (j = i - 32, k = i - 12;j < k; ++j) {
          x[j] += carry - 16 * x[i] * L[j - (i - 32)];
          carry = x[j] + 128 >> 8;
          x[j] -= carry * 256;
        }
        x[j] += carry;
        x[i] = 0;
      }
      carry = 0;
      for (j = 0;j < 32; j++) {
        x[j] += carry - (x[31] >> 4) * L[j];
        carry = x[j] >> 8;
        x[j] &= 255;
      }
      for (j = 0;j < 32; j++)
        x[j] -= carry * L[j];
      for (i = 0;i < 32; i++) {
        x[i + 1] += x[i] >> 8;
        r[i] = x[i] & 255;
      }
    }
    function reduce(r) {
      var x = new Float64Array(64), i;
      for (i = 0;i < 64; i++)
        x[i] = r[i];
      for (i = 0;i < 64; i++)
        r[i] = 0;
      modL(r, x);
    }
    function crypto_sign(sm, m, n, sk) {
      var d = new Uint8Array(64), h = new Uint8Array(64), r = new Uint8Array(64);
      var i, j, x = new Float64Array(64);
      var p = [gf(), gf(), gf(), gf()];
      crypto_hash(d, sk, 32);
      d[0] &= 248;
      d[31] &= 127;
      d[31] |= 64;
      var smlen = n + 64;
      for (i = 0;i < n; i++)
        sm[64 + i] = m[i];
      for (i = 0;i < 32; i++)
        sm[32 + i] = d[32 + i];
      crypto_hash(r, sm.subarray(32), n + 32);
      reduce(r);
      scalarbase(p, r);
      pack(sm, p);
      for (i = 32;i < 64; i++)
        sm[i] = sk[i];
      crypto_hash(h, sm, n + 64);
      reduce(h);
      for (i = 0;i < 64; i++)
        x[i] = 0;
      for (i = 0;i < 32; i++)
        x[i] = r[i];
      for (i = 0;i < 32; i++) {
        for (j = 0;j < 32; j++) {
          x[i + j] += h[i] * d[j];
        }
      }
      modL(sm.subarray(32), x);
      return smlen;
    }
    function unpackneg(r, p) {
      var t = gf(), chk = gf(), num = gf(), den = gf(), den2 = gf(), den4 = gf(), den6 = gf();
      set25519(r[2], gf1);
      unpack25519(r[1], p);
      S(num, r[1]);
      M(den, num, D);
      Z(num, num, r[2]);
      A(den, r[2], den);
      S(den2, den);
      S(den4, den2);
      M(den6, den4, den2);
      M(t, den6, num);
      M(t, t, den);
      pow2523(t, t);
      M(t, t, num);
      M(t, t, den);
      M(t, t, den);
      M(r[0], t, den);
      S(chk, r[0]);
      M(chk, chk, den);
      if (neq25519(chk, num))
        M(r[0], r[0], I);
      S(chk, r[0]);
      M(chk, chk, den);
      if (neq25519(chk, num))
        return -1;
      if (par25519(r[0]) === p[31] >> 7)
        Z(r[0], gf0, r[0]);
      M(r[3], r[0], r[1]);
      return 0;
    }
    function crypto_sign_open(m, sm, n, pk) {
      var i, mlen;
      var t = new Uint8Array(32), h = new Uint8Array(64);
      var p = [gf(), gf(), gf(), gf()], q = [gf(), gf(), gf(), gf()];
      mlen = -1;
      if (n < 64)
        return -1;
      if (unpackneg(q, pk))
        return -1;
      for (i = 0;i < n; i++)
        m[i] = sm[i];
      for (i = 0;i < 32; i++)
        m[i + 32] = pk[i];
      crypto_hash(h, m, n);
      reduce(h);
      scalarmult(p, q, h);
      scalarbase(q, sm.subarray(32));
      add(p, q);
      pack(t, p);
      n -= 64;
      if (crypto_verify_32(sm, 0, t, 0)) {
        for (i = 0;i < n; i++)
          m[i] = 0;
        return -1;
      }
      for (i = 0;i < n; i++)
        m[i] = sm[i + 64];
      mlen = n;
      return mlen;
    }
    var crypto_secretbox_KEYBYTES = 32, crypto_secretbox_NONCEBYTES = 24, crypto_secretbox_ZEROBYTES = 32, crypto_secretbox_BOXZEROBYTES = 16, crypto_scalarmult_BYTES = 32, crypto_scalarmult_SCALARBYTES = 32, crypto_box_PUBLICKEYBYTES = 32, crypto_box_SECRETKEYBYTES = 32, crypto_box_BEFORENMBYTES = 32, crypto_box_NONCEBYTES = crypto_secretbox_NONCEBYTES, crypto_box_ZEROBYTES = crypto_secretbox_ZEROBYTES, crypto_box_BOXZEROBYTES = crypto_secretbox_BOXZEROBYTES, crypto_sign_BYTES = 64, crypto_sign_PUBLICKEYBYTES = 32, crypto_sign_SECRETKEYBYTES = 64, crypto_sign_SEEDBYTES = 32, crypto_hash_BYTES = 64;
    nacl.lowlevel = {
      crypto_core_hsalsa20,
      crypto_stream_xor,
      crypto_stream,
      crypto_stream_salsa20_xor,
      crypto_stream_salsa20,
      crypto_onetimeauth,
      crypto_onetimeauth_verify,
      crypto_verify_16,
      crypto_verify_32,
      crypto_secretbox,
      crypto_secretbox_open,
      crypto_scalarmult,
      crypto_scalarmult_base,
      crypto_box_beforenm,
      crypto_box_afternm,
      crypto_box,
      crypto_box_open,
      crypto_box_keypair,
      crypto_hash,
      crypto_sign,
      crypto_sign_keypair,
      crypto_sign_open,
      crypto_secretbox_KEYBYTES,
      crypto_secretbox_NONCEBYTES,
      crypto_secretbox_ZEROBYTES,
      crypto_secretbox_BOXZEROBYTES,
      crypto_scalarmult_BYTES,
      crypto_scalarmult_SCALARBYTES,
      crypto_box_PUBLICKEYBYTES,
      crypto_box_SECRETKEYBYTES,
      crypto_box_BEFORENMBYTES,
      crypto_box_NONCEBYTES,
      crypto_box_ZEROBYTES,
      crypto_box_BOXZEROBYTES,
      crypto_sign_BYTES,
      crypto_sign_PUBLICKEYBYTES,
      crypto_sign_SECRETKEYBYTES,
      crypto_sign_SEEDBYTES,
      crypto_hash_BYTES
    };
    function checkLengths(k, n) {
      if (k.length !== crypto_secretbox_KEYBYTES)
        throw new Error("bad key size");
      if (n.length !== crypto_secretbox_NONCEBYTES)
        throw new Error("bad nonce size");
    }
    function checkBoxLengths(pk, sk) {
      if (pk.length !== crypto_box_PUBLICKEYBYTES)
        throw new Error("bad public key size");
      if (sk.length !== crypto_box_SECRETKEYBYTES)
        throw new Error("bad secret key size");
    }
    function checkArrayTypes() {
      var t, i;
      for (i = 0;i < arguments.length; i++) {
        if ((t = Object.prototype.toString.call(arguments[i])) !== "[object Uint8Array]")
          throw new TypeError("unexpected type " + t + ", use Uint8Array");
      }
    }
    function cleanup(arr) {
      for (var i = 0;i < arr.length; i++)
        arr[i] = 0;
    }
    if (!nacl.util) {
      nacl.util = {};
      nacl.util.decodeUTF8 = nacl.util.encodeUTF8 = nacl.util.encodeBase64 = nacl.util.decodeBase64 = function() {
        throw new Error("nacl.util moved into separate package: https://github.com/dchest/tweetnacl-util-js");
      };
    }
    nacl.randomBytes = function(n) {
      var b = new Uint8Array(n);
      randombytes(b, n);
      return b;
    };
    nacl.secretbox = function(msg, nonce, key) {
      checkArrayTypes(msg, nonce, key);
      checkLengths(key, nonce);
      var m = new Uint8Array(crypto_secretbox_ZEROBYTES + msg.length);
      var c = new Uint8Array(m.length);
      for (var i = 0;i < msg.length; i++)
        m[i + crypto_secretbox_ZEROBYTES] = msg[i];
      crypto_secretbox(c, m, m.length, nonce, key);
      return c.subarray(crypto_secretbox_BOXZEROBYTES);
    };
    nacl.secretbox.open = function(box, nonce, key) {
      checkArrayTypes(box, nonce, key);
      checkLengths(key, nonce);
      var c = new Uint8Array(crypto_secretbox_BOXZEROBYTES + box.length);
      var m = new Uint8Array(c.length);
      for (var i = 0;i < box.length; i++)
        c[i + crypto_secretbox_BOXZEROBYTES] = box[i];
      if (c.length < 32)
        return false;
      if (crypto_secretbox_open(m, c, c.length, nonce, key) !== 0)
        return false;
      return m.subarray(crypto_secretbox_ZEROBYTES);
    };
    nacl.secretbox.keyLength = crypto_secretbox_KEYBYTES;
    nacl.secretbox.nonceLength = crypto_secretbox_NONCEBYTES;
    nacl.secretbox.overheadLength = crypto_secretbox_BOXZEROBYTES;
    nacl.scalarMult = function(n, p) {
      checkArrayTypes(n, p);
      if (n.length !== crypto_scalarmult_SCALARBYTES)
        throw new Error("bad n size");
      if (p.length !== crypto_scalarmult_BYTES)
        throw new Error("bad p size");
      var q = new Uint8Array(crypto_scalarmult_BYTES);
      crypto_scalarmult(q, n, p);
      return q;
    };
    nacl.scalarMult.base = function(n) {
      checkArrayTypes(n);
      if (n.length !== crypto_scalarmult_SCALARBYTES)
        throw new Error("bad n size");
      var q = new Uint8Array(crypto_scalarmult_BYTES);
      crypto_scalarmult_base(q, n);
      return q;
    };
    nacl.scalarMult.scalarLength = crypto_scalarmult_SCALARBYTES;
    nacl.scalarMult.groupElementLength = crypto_scalarmult_BYTES;
    nacl.box = function(msg, nonce, publicKey, secretKey) {
      var k = nacl.box.before(publicKey, secretKey);
      return nacl.secretbox(msg, nonce, k);
    };
    nacl.box.before = function(publicKey, secretKey) {
      checkArrayTypes(publicKey, secretKey);
      checkBoxLengths(publicKey, secretKey);
      var k = new Uint8Array(crypto_box_BEFORENMBYTES);
      crypto_box_beforenm(k, publicKey, secretKey);
      return k;
    };
    nacl.box.after = nacl.secretbox;
    nacl.box.open = function(msg, nonce, publicKey, secretKey) {
      var k = nacl.box.before(publicKey, secretKey);
      return nacl.secretbox.open(msg, nonce, k);
    };
    nacl.box.open.after = nacl.secretbox.open;
    nacl.box.keyPair = function() {
      var pk = new Uint8Array(crypto_box_PUBLICKEYBYTES);
      var sk = new Uint8Array(crypto_box_SECRETKEYBYTES);
      crypto_box_keypair(pk, sk);
      return { publicKey: pk, secretKey: sk };
    };
    nacl.box.keyPair.fromSecretKey = function(secretKey) {
      checkArrayTypes(secretKey);
      if (secretKey.length !== crypto_box_SECRETKEYBYTES)
        throw new Error("bad secret key size");
      var pk = new Uint8Array(crypto_box_PUBLICKEYBYTES);
      crypto_scalarmult_base(pk, secretKey);
      return { publicKey: pk, secretKey: new Uint8Array(secretKey) };
    };
    nacl.box.publicKeyLength = crypto_box_PUBLICKEYBYTES;
    nacl.box.secretKeyLength = crypto_box_SECRETKEYBYTES;
    nacl.box.sharedKeyLength = crypto_box_BEFORENMBYTES;
    nacl.box.nonceLength = crypto_box_NONCEBYTES;
    nacl.box.overheadLength = nacl.secretbox.overheadLength;
    nacl.sign = function(msg, secretKey) {
      checkArrayTypes(msg, secretKey);
      if (secretKey.length !== crypto_sign_SECRETKEYBYTES)
        throw new Error("bad secret key size");
      var signedMsg = new Uint8Array(crypto_sign_BYTES + msg.length);
      crypto_sign(signedMsg, msg, msg.length, secretKey);
      return signedMsg;
    };
    nacl.sign.open = function(signedMsg, publicKey) {
      if (arguments.length !== 2)
        throw new Error("nacl.sign.open accepts 2 arguments; did you mean to use nacl.sign.detached.verify?");
      checkArrayTypes(signedMsg, publicKey);
      if (publicKey.length !== crypto_sign_PUBLICKEYBYTES)
        throw new Error("bad public key size");
      var tmp = new Uint8Array(signedMsg.length);
      var mlen = crypto_sign_open(tmp, signedMsg, signedMsg.length, publicKey);
      if (mlen < 0)
        return null;
      var m = new Uint8Array(mlen);
      for (var i = 0;i < m.length; i++)
        m[i] = tmp[i];
      return m;
    };
    nacl.sign.detached = function(msg, secretKey) {
      var signedMsg = nacl.sign(msg, secretKey);
      var sig = new Uint8Array(crypto_sign_BYTES);
      for (var i = 0;i < sig.length; i++)
        sig[i] = signedMsg[i];
      return sig;
    };
    nacl.sign.detached.verify = function(msg, sig, publicKey) {
      checkArrayTypes(msg, sig, publicKey);
      if (sig.length !== crypto_sign_BYTES)
        throw new Error("bad signature size");
      if (publicKey.length !== crypto_sign_PUBLICKEYBYTES)
        throw new Error("bad public key size");
      var sm = new Uint8Array(crypto_sign_BYTES + msg.length);
      var m = new Uint8Array(crypto_sign_BYTES + msg.length);
      var i;
      for (i = 0;i < crypto_sign_BYTES; i++)
        sm[i] = sig[i];
      for (i = 0;i < msg.length; i++)
        sm[i + crypto_sign_BYTES] = msg[i];
      return crypto_sign_open(m, sm, sm.length, publicKey) >= 0;
    };
    nacl.sign.keyPair = function() {
      var pk = new Uint8Array(crypto_sign_PUBLICKEYBYTES);
      var sk = new Uint8Array(crypto_sign_SECRETKEYBYTES);
      crypto_sign_keypair(pk, sk);
      return { publicKey: pk, secretKey: sk };
    };
    nacl.sign.keyPair.fromSecretKey = function(secretKey) {
      checkArrayTypes(secretKey);
      if (secretKey.length !== crypto_sign_SECRETKEYBYTES)
        throw new Error("bad secret key size");
      var pk = new Uint8Array(crypto_sign_PUBLICKEYBYTES);
      for (var i = 0;i < pk.length; i++)
        pk[i] = secretKey[32 + i];
      return { publicKey: pk, secretKey: new Uint8Array(secretKey) };
    };
    nacl.sign.keyPair.fromSeed = function(seed) {
      checkArrayTypes(seed);
      if (seed.length !== crypto_sign_SEEDBYTES)
        throw new Error("bad seed size");
      var pk = new Uint8Array(crypto_sign_PUBLICKEYBYTES);
      var sk = new Uint8Array(crypto_sign_SECRETKEYBYTES);
      for (var i = 0;i < 32; i++)
        sk[i] = seed[i];
      crypto_sign_keypair(pk, sk, true);
      return { publicKey: pk, secretKey: sk };
    };
    nacl.sign.publicKeyLength = crypto_sign_PUBLICKEYBYTES;
    nacl.sign.secretKeyLength = crypto_sign_SECRETKEYBYTES;
    nacl.sign.seedLength = crypto_sign_SEEDBYTES;
    nacl.sign.signatureLength = crypto_sign_BYTES;
    nacl.hash = function(msg) {
      checkArrayTypes(msg);
      var h = new Uint8Array(crypto_hash_BYTES);
      crypto_hash(h, msg, msg.length);
      return h;
    };
    nacl.hash.hashLength = crypto_hash_BYTES;
    nacl.verify = function(x, y) {
      checkArrayTypes(x, y);
      if (x.length === 0 || y.length === 0)
        return false;
      if (x.length !== y.length)
        return false;
      return vn(x, 0, y, 0, x.length) === 0 ? true : false;
    };
    nacl.setPRNG = function(fn) {
      randombytes = fn;
    };
    (function() {
      var crypto = typeof self !== "undefined" ? self.crypto || self.msCrypto : null;
      if (crypto && crypto.getRandomValues) {
        var QUOTA = 65536;
        nacl.setPRNG(function(x, n) {
          var i, v = new Uint8Array(n);
          for (i = 0;i < n; i += QUOTA) {
            crypto.getRandomValues(v.subarray(i, i + Math.min(n - i, QUOTA)));
          }
          for (i = 0;i < n; i++)
            x[i] = v[i];
          cleanup(v);
        });
      } else if (true) {
        crypto = __require("crypto");
        if (crypto && crypto.randomBytes) {
          nacl.setPRNG(function(x, n) {
            var i, v = crypto.randomBytes(n);
            for (i = 0;i < n; i++)
              x[i] = v[i];
            cleanup(v);
          });
        }
      }
    })();
  })(typeof module !== "undefined" && module.exports ? module.exports : self.nacl = self.nacl || {});
});

// node_modules/bcrypt-pbkdf/index.js
var require_bcrypt_pbkdf = __commonJS(function(exports, module) {
  var crypto_hash_sha512 = require_nacl_fast().lowlevel.crypto_hash;
  var BLF_J = 0;
  var Blowfish = function() {
    this.S = [
      new Uint32Array([
        3509652390,
        2564797868,
        805139163,
        3491422135,
        3101798381,
        1780907670,
        3128725573,
        4046225305,
        614570311,
        3012652279,
        134345442,
        2240740374,
        1667834072,
        1901547113,
        2757295779,
        4103290238,
        227898511,
        1921955416,
        1904987480,
        2182433518,
        2069144605,
        3260701109,
        2620446009,
        720527379,
        3318853667,
        677414384,
        3393288472,
        3101374703,
        2390351024,
        1614419982,
        1822297739,
        2954791486,
        3608508353,
        3174124327,
        2024746970,
        1432378464,
        3864339955,
        2857741204,
        1464375394,
        1676153920,
        1439316330,
        715854006,
        3033291828,
        289532110,
        2706671279,
        2087905683,
        3018724369,
        1668267050,
        732546397,
        1947742710,
        3462151702,
        2609353502,
        2950085171,
        1814351708,
        2050118529,
        680887927,
        999245976,
        1800124847,
        3300911131,
        1713906067,
        1641548236,
        4213287313,
        1216130144,
        1575780402,
        4018429277,
        3917837745,
        3693486850,
        3949271944,
        596196993,
        3549867205,
        258830323,
        2213823033,
        772490370,
        2760122372,
        1774776394,
        2652871518,
        566650946,
        4142492826,
        1728879713,
        2882767088,
        1783734482,
        3629395816,
        2517608232,
        2874225571,
        1861159788,
        326777828,
        3124490320,
        2130389656,
        2716951837,
        967770486,
        1724537150,
        2185432712,
        2364442137,
        1164943284,
        2105845187,
        998989502,
        3765401048,
        2244026483,
        1075463327,
        1455516326,
        1322494562,
        910128902,
        469688178,
        1117454909,
        936433444,
        3490320968,
        3675253459,
        1240580251,
        122909385,
        2157517691,
        634681816,
        4142456567,
        3825094682,
        3061402683,
        2540495037,
        79693498,
        3249098678,
        1084186820,
        1583128258,
        426386531,
        1761308591,
        1047286709,
        322548459,
        995290223,
        1845252383,
        2603652396,
        3431023940,
        2942221577,
        3202600964,
        3727903485,
        1712269319,
        422464435,
        3234572375,
        1170764815,
        3523960633,
        3117677531,
        1434042557,
        442511882,
        3600875718,
        1076654713,
        1738483198,
        4213154764,
        2393238008,
        3677496056,
        1014306527,
        4251020053,
        793779912,
        2902807211,
        842905082,
        4246964064,
        1395751752,
        1040244610,
        2656851899,
        3396308128,
        445077038,
        3742853595,
        3577915638,
        679411651,
        2892444358,
        2354009459,
        1767581616,
        3150600392,
        3791627101,
        3102740896,
        284835224,
        4246832056,
        1258075500,
        768725851,
        2589189241,
        3069724005,
        3532540348,
        1274779536,
        3789419226,
        2764799539,
        1660621633,
        3471099624,
        4011903706,
        913787905,
        3497959166,
        737222580,
        2514213453,
        2928710040,
        3937242737,
        1804850592,
        3499020752,
        2949064160,
        2386320175,
        2390070455,
        2415321851,
        4061277028,
        2290661394,
        2416832540,
        1336762016,
        1754252060,
        3520065937,
        3014181293,
        791618072,
        3188594551,
        3933548030,
        2332172193,
        3852520463,
        3043980520,
        413987798,
        3465142937,
        3030929376,
        4245938359,
        2093235073,
        3534596313,
        375366246,
        2157278981,
        2479649556,
        555357303,
        3870105701,
        2008414854,
        3344188149,
        4221384143,
        3956125452,
        2067696032,
        3594591187,
        2921233993,
        2428461,
        544322398,
        577241275,
        1471733935,
        610547355,
        4027169054,
        1432588573,
        1507829418,
        2025931657,
        3646575487,
        545086370,
        48609733,
        2200306550,
        1653985193,
        298326376,
        1316178497,
        3007786442,
        2064951626,
        458293330,
        2589141269,
        3591329599,
        3164325604,
        727753846,
        2179363840,
        146436021,
        1461446943,
        4069977195,
        705550613,
        3059967265,
        3887724982,
        4281599278,
        3313849956,
        1404054877,
        2845806497,
        146425753,
        1854211946
      ]),
      new Uint32Array([
        1266315497,
        3048417604,
        3681880366,
        3289982499,
        2909710000,
        1235738493,
        2632868024,
        2414719590,
        3970600049,
        1771706367,
        1449415276,
        3266420449,
        422970021,
        1963543593,
        2690192192,
        3826793022,
        1062508698,
        1531092325,
        1804592342,
        2583117782,
        2714934279,
        4024971509,
        1294809318,
        4028980673,
        1289560198,
        2221992742,
        1669523910,
        35572830,
        157838143,
        1052438473,
        1016535060,
        1802137761,
        1753167236,
        1386275462,
        3080475397,
        2857371447,
        1040679964,
        2145300060,
        2390574316,
        1461121720,
        2956646967,
        4031777805,
        4028374788,
        33600511,
        2920084762,
        1018524850,
        629373528,
        3691585981,
        3515945977,
        2091462646,
        2486323059,
        586499841,
        988145025,
        935516892,
        3367335476,
        2599673255,
        2839830854,
        265290510,
        3972581182,
        2759138881,
        3795373465,
        1005194799,
        847297441,
        406762289,
        1314163512,
        1332590856,
        1866599683,
        4127851711,
        750260880,
        613907577,
        1450815602,
        3165620655,
        3734664991,
        3650291728,
        3012275730,
        3704569646,
        1427272223,
        778793252,
        1343938022,
        2676280711,
        2052605720,
        1946737175,
        3164576444,
        3914038668,
        3967478842,
        3682934266,
        1661551462,
        3294938066,
        4011595847,
        840292616,
        3712170807,
        616741398,
        312560963,
        711312465,
        1351876610,
        322626781,
        1910503582,
        271666773,
        2175563734,
        1594956187,
        70604529,
        3617834859,
        1007753275,
        1495573769,
        4069517037,
        2549218298,
        2663038764,
        504708206,
        2263041392,
        3941167025,
        2249088522,
        1514023603,
        1998579484,
        1312622330,
        694541497,
        2582060303,
        2151582166,
        1382467621,
        776784248,
        2618340202,
        3323268794,
        2497899128,
        2784771155,
        503983604,
        4076293799,
        907881277,
        423175695,
        432175456,
        1378068232,
        4145222326,
        3954048622,
        3938656102,
        3820766613,
        2793130115,
        2977904593,
        26017576,
        3274890735,
        3194772133,
        1700274565,
        1756076034,
        4006520079,
        3677328699,
        720338349,
        1533947780,
        354530856,
        688349552,
        3973924725,
        1637815568,
        332179504,
        3949051286,
        53804574,
        2852348879,
        3044236432,
        1282449977,
        3583942155,
        3416972820,
        4006381244,
        1617046695,
        2628476075,
        3002303598,
        1686838959,
        431878346,
        2686675385,
        1700445008,
        1080580658,
        1009431731,
        832498133,
        3223435511,
        2605976345,
        2271191193,
        2516031870,
        1648197032,
        4164389018,
        2548247927,
        300782431,
        375919233,
        238389289,
        3353747414,
        2531188641,
        2019080857,
        1475708069,
        455242339,
        2609103871,
        448939670,
        3451063019,
        1395535956,
        2413381860,
        1841049896,
        1491858159,
        885456874,
        4264095073,
        4001119347,
        1565136089,
        3898914787,
        1108368660,
        540939232,
        1173283510,
        2745871338,
        3681308437,
        4207628240,
        3343053890,
        4016749493,
        1699691293,
        1103962373,
        3625875870,
        2256883143,
        3830138730,
        1031889488,
        3479347698,
        1535977030,
        4236805024,
        3251091107,
        2132092099,
        1774941330,
        1199868427,
        1452454533,
        157007616,
        2904115357,
        342012276,
        595725824,
        1480756522,
        206960106,
        497939518,
        591360097,
        863170706,
        2375253569,
        3596610801,
        1814182875,
        2094937945,
        3421402208,
        1082520231,
        3463918190,
        2785509508,
        435703966,
        3908032597,
        1641649973,
        2842273706,
        3305899714,
        1510255612,
        2148256476,
        2655287854,
        3276092548,
        4258621189,
        236887753,
        3681803219,
        274041037,
        1734335097,
        3815195456,
        3317970021,
        1899903192,
        1026095262,
        4050517792,
        356393447,
        2410691914,
        3873677099,
        3682840055
      ]),
      new Uint32Array([
        3913112168,
        2491498743,
        4132185628,
        2489919796,
        1091903735,
        1979897079,
        3170134830,
        3567386728,
        3557303409,
        857797738,
        1136121015,
        1342202287,
        507115054,
        2535736646,
        337727348,
        3213592640,
        1301675037,
        2528481711,
        1895095763,
        1721773893,
        3216771564,
        62756741,
        2142006736,
        835421444,
        2531993523,
        1442658625,
        3659876326,
        2882144922,
        676362277,
        1392781812,
        170690266,
        3921047035,
        1759253602,
        3611846912,
        1745797284,
        664899054,
        1329594018,
        3901205900,
        3045908486,
        2062866102,
        2865634940,
        3543621612,
        3464012697,
        1080764994,
        553557557,
        3656615353,
        3996768171,
        991055499,
        499776247,
        1265440854,
        648242737,
        3940784050,
        980351604,
        3713745714,
        1749149687,
        3396870395,
        4211799374,
        3640570775,
        1161844396,
        3125318951,
        1431517754,
        545492359,
        4268468663,
        3499529547,
        1437099964,
        2702547544,
        3433638243,
        2581715763,
        2787789398,
        1060185593,
        1593081372,
        2418618748,
        4260947970,
        69676912,
        2159744348,
        86519011,
        2512459080,
        3838209314,
        1220612927,
        3339683548,
        133810670,
        1090789135,
        1078426020,
        1569222167,
        845107691,
        3583754449,
        4072456591,
        1091646820,
        628848692,
        1613405280,
        3757631651,
        526609435,
        236106946,
        48312990,
        2942717905,
        3402727701,
        1797494240,
        859738849,
        992217954,
        4005476642,
        2243076622,
        3870952857,
        3732016268,
        765654824,
        3490871365,
        2511836413,
        1685915746,
        3888969200,
        1414112111,
        2273134842,
        3281911079,
        4080962846,
        172450625,
        2569994100,
        980381355,
        4109958455,
        2819808352,
        2716589560,
        2568741196,
        3681446669,
        3329971472,
        1835478071,
        660984891,
        3704678404,
        4045999559,
        3422617507,
        3040415634,
        1762651403,
        1719377915,
        3470491036,
        2693910283,
        3642056355,
        3138596744,
        1364962596,
        2073328063,
        1983633131,
        926494387,
        3423689081,
        2150032023,
        4096667949,
        1749200295,
        3328846651,
        309677260,
        2016342300,
        1779581495,
        3079819751,
        111262694,
        1274766160,
        443224088,
        298511866,
        1025883608,
        3806446537,
        1145181785,
        168956806,
        3641502830,
        3584813610,
        1689216846,
        3666258015,
        3200248200,
        1692713982,
        2646376535,
        4042768518,
        1618508792,
        1610833997,
        3523052358,
        4130873264,
        2001055236,
        3610705100,
        2202168115,
        4028541809,
        2961195399,
        1006657119,
        2006996926,
        3186142756,
        1430667929,
        3210227297,
        1314452623,
        4074634658,
        4101304120,
        2273951170,
        1399257539,
        3367210612,
        3027628629,
        1190975929,
        2062231137,
        2333990788,
        2221543033,
        2438960610,
        1181637006,
        548689776,
        2362791313,
        3372408396,
        3104550113,
        3145860560,
        296247880,
        1970579870,
        3078560182,
        3769228297,
        1714227617,
        3291629107,
        3898220290,
        166772364,
        1251581989,
        493813264,
        448347421,
        195405023,
        2709975567,
        677966185,
        3703036547,
        1463355134,
        2715995803,
        1338867538,
        1343315457,
        2802222074,
        2684532164,
        233230375,
        2599980071,
        2000651841,
        3277868038,
        1638401717,
        4028070440,
        3237316320,
        6314154,
        819756386,
        300326615,
        590932579,
        1405279636,
        3267499572,
        3150704214,
        2428286686,
        3959192993,
        3461946742,
        1862657033,
        1266418056,
        963775037,
        2089974820,
        2263052895,
        1917689273,
        448879540,
        3550394620,
        3981727096,
        150775221,
        3627908307,
        1303187396,
        508620638,
        2975983352,
        2726630617,
        1817252668,
        1876281319,
        1457606340,
        908771278,
        3720792119,
        3617206836,
        2455994898,
        1729034894,
        1080033504
      ]),
      new Uint32Array([
        976866871,
        3556439503,
        2881648439,
        1522871579,
        1555064734,
        1336096578,
        3548522304,
        2579274686,
        3574697629,
        3205460757,
        3593280638,
        3338716283,
        3079412587,
        564236357,
        2993598910,
        1781952180,
        1464380207,
        3163844217,
        3332601554,
        1699332808,
        1393555694,
        1183702653,
        3581086237,
        1288719814,
        691649499,
        2847557200,
        2895455976,
        3193889540,
        2717570544,
        1781354906,
        1676643554,
        2592534050,
        3230253752,
        1126444790,
        2770207658,
        2633158820,
        2210423226,
        2615765581,
        2414155088,
        3127139286,
        673620729,
        2805611233,
        1269405062,
        4015350505,
        3341807571,
        4149409754,
        1057255273,
        2012875353,
        2162469141,
        2276492801,
        2601117357,
        993977747,
        3918593370,
        2654263191,
        753973209,
        36408145,
        2530585658,
        25011837,
        3520020182,
        2088578344,
        530523599,
        2918365339,
        1524020338,
        1518925132,
        3760827505,
        3759777254,
        1202760957,
        3985898139,
        3906192525,
        674977740,
        4174734889,
        2031300136,
        2019492241,
        3983892565,
        4153806404,
        3822280332,
        352677332,
        2297720250,
        60907813,
        90501309,
        3286998549,
        1016092578,
        2535922412,
        2839152426,
        457141659,
        509813237,
        4120667899,
        652014361,
        1966332200,
        2975202805,
        55981186,
        2327461051,
        676427537,
        3255491064,
        2882294119,
        3433927263,
        1307055953,
        942726286,
        933058658,
        2468411793,
        3933900994,
        4215176142,
        1361170020,
        2001714738,
        2830558078,
        3274259782,
        1222529897,
        1679025792,
        2729314320,
        3714953764,
        1770335741,
        151462246,
        3013232138,
        1682292957,
        1483529935,
        471910574,
        1539241949,
        458788160,
        3436315007,
        1807016891,
        3718408830,
        978976581,
        1043663428,
        3165965781,
        1927990952,
        4200891579,
        2372276910,
        3208408903,
        3533431907,
        1412390302,
        2931980059,
        4132332400,
        1947078029,
        3881505623,
        4168226417,
        2941484381,
        1077988104,
        1320477388,
        886195818,
        18198404,
        3786409000,
        2509781533,
        112762804,
        3463356488,
        1866414978,
        891333506,
        18488651,
        661792760,
        1628790961,
        3885187036,
        3141171499,
        876946877,
        2693282273,
        1372485963,
        791857591,
        2686433993,
        3759982718,
        3167212022,
        3472953795,
        2716379847,
        445679433,
        3561995674,
        3504004811,
        3574258232,
        54117162,
        3331405415,
        2381918588,
        3769707343,
        4154350007,
        1140177722,
        4074052095,
        668550556,
        3214352940,
        367459370,
        261225585,
        2610173221,
        4209349473,
        3468074219,
        3265815641,
        314222801,
        3066103646,
        3808782860,
        282218597,
        3406013506,
        3773591054,
        379116347,
        1285071038,
        846784868,
        2669647154,
        3771962079,
        3550491691,
        2305946142,
        453669953,
        1268987020,
        3317592352,
        3279303384,
        3744833421,
        2610507566,
        3859509063,
        266596637,
        3847019092,
        517658769,
        3462560207,
        3443424879,
        370717030,
        4247526661,
        2224018117,
        4143653529,
        4112773975,
        2788324899,
        2477274417,
        1456262402,
        2901442914,
        1517677493,
        1846949527,
        2295493580,
        3734397586,
        2176403920,
        1280348187,
        1908823572,
        3871786941,
        846861322,
        1172426758,
        3287448474,
        3383383037,
        1655181056,
        3139813346,
        901632758,
        1897031941,
        2986607138,
        3066810236,
        3447102507,
        1393639104,
        373351379,
        950779232,
        625454576,
        3124240540,
        4148612726,
        2007998917,
        544563296,
        2244738638,
        2330496472,
        2058025392,
        1291430526,
        424198748,
        50039436,
        29584100,
        3605783033,
        2429876329,
        2791104160,
        1057563949,
        3255363231,
        3075367218,
        3463963227,
        1469046755,
        985887462
      ])
    ];
    this.P = new Uint32Array([
      608135816,
      2242054355,
      320440878,
      57701188,
      2752067618,
      698298832,
      137296536,
      3964562569,
      1160258022,
      953160567,
      3193202383,
      887688300,
      3232508343,
      3380367581,
      1065670069,
      3041331479,
      2450970073,
      2306472731
    ]);
  };
  function F(S, x8, i) {
    return (S[0][x8[i + 3]] + S[1][x8[i + 2]] ^ S[2][x8[i + 1]]) + S[3][x8[i]];
  }
  Blowfish.prototype.encipher = function(x, x8) {
    if (x8 === undefined) {
      x8 = new Uint8Array(x.buffer);
      if (x.byteOffset !== 0)
        x8 = x8.subarray(x.byteOffset);
    }
    x[0] ^= this.P[0];
    for (var i = 1;i < 16; i += 2) {
      x[1] ^= F(this.S, x8, 0) ^ this.P[i];
      x[0] ^= F(this.S, x8, 4) ^ this.P[i + 1];
    }
    var t = x[0];
    x[0] = x[1] ^ this.P[17];
    x[1] = t;
  };
  Blowfish.prototype.decipher = function(x) {
    var x8 = new Uint8Array(x.buffer);
    if (x.byteOffset !== 0)
      x8 = x8.subarray(x.byteOffset);
    x[0] ^= this.P[17];
    for (var i = 16;i > 0; i -= 2) {
      x[1] ^= F(this.S, x8, 0) ^ this.P[i];
      x[0] ^= F(this.S, x8, 4) ^ this.P[i - 1];
    }
    var t = x[0];
    x[0] = x[1] ^ this.P[0];
    x[1] = t;
  };
  function stream2word(data, databytes) {
    var i, temp = 0;
    for (i = 0;i < 4; i++, BLF_J++) {
      if (BLF_J >= databytes)
        BLF_J = 0;
      temp = temp << 8 | data[BLF_J];
    }
    return temp;
  }
  Blowfish.prototype.expand0state = function(key, keybytes) {
    var d = new Uint32Array(2), i, k;
    var d8 = new Uint8Array(d.buffer);
    for (i = 0, BLF_J = 0;i < 18; i++) {
      this.P[i] ^= stream2word(key, keybytes);
    }
    BLF_J = 0;
    for (i = 0;i < 18; i += 2) {
      this.encipher(d, d8);
      this.P[i] = d[0];
      this.P[i + 1] = d[1];
    }
    for (i = 0;i < 4; i++) {
      for (k = 0;k < 256; k += 2) {
        this.encipher(d, d8);
        this.S[i][k] = d[0];
        this.S[i][k + 1] = d[1];
      }
    }
  };
  Blowfish.prototype.expandstate = function(data, databytes, key, keybytes) {
    var d = new Uint32Array(2), i, k;
    for (i = 0, BLF_J = 0;i < 18; i++) {
      this.P[i] ^= stream2word(key, keybytes);
    }
    for (i = 0, BLF_J = 0;i < 18; i += 2) {
      d[0] ^= stream2word(data, databytes);
      d[1] ^= stream2word(data, databytes);
      this.encipher(d);
      this.P[i] = d[0];
      this.P[i + 1] = d[1];
    }
    for (i = 0;i < 4; i++) {
      for (k = 0;k < 256; k += 2) {
        d[0] ^= stream2word(data, databytes);
        d[1] ^= stream2word(data, databytes);
        this.encipher(d);
        this.S[i][k] = d[0];
        this.S[i][k + 1] = d[1];
      }
    }
    BLF_J = 0;
  };
  Blowfish.prototype.enc = function(data, blocks) {
    for (var i = 0;i < blocks; i++) {
      this.encipher(data.subarray(i * 2));
    }
  };
  Blowfish.prototype.dec = function(data, blocks) {
    for (var i = 0;i < blocks; i++) {
      this.decipher(data.subarray(i * 2));
    }
  };
  var BCRYPT_BLOCKS = 8;
  var BCRYPT_HASHSIZE = 32;
  function bcrypt_hash(sha2pass, sha2salt, out) {
    var state = new Blowfish, cdata = new Uint32Array(BCRYPT_BLOCKS), i, ciphertext = new Uint8Array([
      79,
      120,
      121,
      99,
      104,
      114,
      111,
      109,
      97,
      116,
      105,
      99,
      66,
      108,
      111,
      119,
      102,
      105,
      115,
      104,
      83,
      119,
      97,
      116,
      68,
      121,
      110,
      97,
      109,
      105,
      116,
      101
    ]);
    state.expandstate(sha2salt, 64, sha2pass, 64);
    for (i = 0;i < 64; i++) {
      state.expand0state(sha2salt, 64);
      state.expand0state(sha2pass, 64);
    }
    for (i = 0;i < BCRYPT_BLOCKS; i++)
      cdata[i] = stream2word(ciphertext, ciphertext.byteLength);
    for (i = 0;i < 64; i++)
      state.enc(cdata, cdata.byteLength / 8);
    for (i = 0;i < BCRYPT_BLOCKS; i++) {
      out[4 * i + 3] = cdata[i] >>> 24;
      out[4 * i + 2] = cdata[i] >>> 16;
      out[4 * i + 1] = cdata[i] >>> 8;
      out[4 * i + 0] = cdata[i];
    }
  }
  function bcrypt_pbkdf(pass, passlen, salt, saltlen, key, keylen, rounds) {
    var sha2pass = new Uint8Array(64), sha2salt = new Uint8Array(64), out = new Uint8Array(BCRYPT_HASHSIZE), tmpout = new Uint8Array(BCRYPT_HASHSIZE), countsalt = new Uint8Array(saltlen + 4), i, j, amt, stride, dest, count, origkeylen = keylen;
    if (rounds < 1)
      return -1;
    if (passlen === 0 || saltlen === 0 || keylen === 0 || keylen > out.byteLength * out.byteLength || saltlen > 1 << 20)
      return -1;
    stride = Math.floor((keylen + out.byteLength - 1) / out.byteLength);
    amt = Math.floor((keylen + stride - 1) / stride);
    for (i = 0;i < saltlen; i++)
      countsalt[i] = salt[i];
    crypto_hash_sha512(sha2pass, pass, passlen);
    for (count = 1;keylen > 0; count++) {
      countsalt[saltlen + 0] = count >>> 24;
      countsalt[saltlen + 1] = count >>> 16;
      countsalt[saltlen + 2] = count >>> 8;
      countsalt[saltlen + 3] = count;
      crypto_hash_sha512(sha2salt, countsalt, saltlen + 4);
      bcrypt_hash(sha2pass, sha2salt, tmpout);
      for (i = out.byteLength;i--; )
        out[i] = tmpout[i];
      for (i = 1;i < rounds; i++) {
        crypto_hash_sha512(sha2salt, tmpout, tmpout.byteLength);
        bcrypt_hash(sha2pass, sha2salt, tmpout);
        for (j = 0;j < out.byteLength; j++)
          out[j] ^= tmpout[j];
      }
      amt = Math.min(amt, keylen);
      for (i = 0;i < amt; i++) {
        dest = i * stride + (count - 1);
        if (dest >= origkeylen)
          break;
        key[dest] = out[i];
      }
      keylen -= i;
    }
    return 0;
  }
  module.exports = {
    BLOCKS: BCRYPT_BLOCKS,
    HASHSIZE: BCRYPT_HASHSIZE,
    hash: bcrypt_hash,
    pbkdf: bcrypt_pbkdf
  };
});

// node_modules/ssh2/lib/protocol/constants.js
var require_constants = __commonJS(function(exports, module) {
  var crypto = __require("crypto");
  var cpuInfo;
  try {
    cpuInfo = __require("cpu-features")();
  } catch {}
  var { bindingAvailable, CIPHER_INFO, MAC_INFO } = require_crypto();
  var { poly1305Supported } = require_utils();
  var eddsaSupported = (() => {
    if (typeof crypto.sign === "function" && typeof crypto.verify === "function") {
      const key = `-----BEGIN PRIVATE KEY-----\r
MC4CAQAwBQYDK2VwBCIEIHKj+sVa9WcD` + `/q2DJUJaf43Kptc8xYuUQA4bOFj9vC8T\r
-----END PRIVATE KEY-----`;
      const data = Buffer.from("a");
      let sig;
      let verified;
      try {
        sig = crypto.sign(null, data, key);
        verified = crypto.verify(null, data, key, sig);
      } catch {}
      return Buffer.isBuffer(sig) && sig.length === 64 && verified === true;
    }
    return false;
  })();
  var curve25519Supported = typeof crypto.diffieHellman === "function" && typeof crypto.generateKeyPairSync === "function" && typeof crypto.createPublicKey === "function";
  var mlkem768x25519Supported = (() => {
    if (!curve25519Supported)
      return false;
    if (typeof crypto.generateKeyPairSync !== "function")
      return false;
    try {
      crypto.generateKeyPairSync("ml-kem-768");
    } catch {
      return false;
    }
    return typeof crypto.encapsulate === "function" && typeof crypto.decapsulate === "function";
  })();
  var DEFAULT_KEX = [
    "ecdh-sha2-nistp256",
    "ecdh-sha2-nistp384",
    "ecdh-sha2-nistp521",
    "diffie-hellman-group-exchange-sha256",
    "diffie-hellman-group14-sha256",
    "diffie-hellman-group15-sha512",
    "diffie-hellman-group16-sha512",
    "diffie-hellman-group17-sha512",
    "diffie-hellman-group18-sha512"
  ];
  if (curve25519Supported) {
    DEFAULT_KEX.unshift("curve25519-sha256");
    DEFAULT_KEX.unshift("curve25519-sha256@libssh.org");
  }
  if (mlkem768x25519Supported)
    DEFAULT_KEX.unshift("mlkem768x25519-sha256");
  var SUPPORTED_KEX = DEFAULT_KEX.concat([
    "diffie-hellman-group-exchange-sha1",
    "diffie-hellman-group14-sha1",
    "diffie-hellman-group1-sha1"
  ]);
  var DEFAULT_SERVER_HOST_KEY = [
    "ecdsa-sha2-nistp256",
    "ecdsa-sha2-nistp384",
    "ecdsa-sha2-nistp521",
    "rsa-sha2-512",
    "rsa-sha2-256",
    "ssh-rsa"
  ];
  if (eddsaSupported)
    DEFAULT_SERVER_HOST_KEY.unshift("ssh-ed25519");
  var SUPPORTED_SERVER_HOST_KEY = DEFAULT_SERVER_HOST_KEY.concat([
    "ssh-dss"
  ]);
  var canUseCipher = (() => {
    const ciphers = crypto.getCiphers();
    return (name) => ciphers.includes(CIPHER_INFO[name].sslName);
  })();
  var DEFAULT_CIPHER = [
    "aes128-gcm@openssh.com",
    "aes256-gcm@openssh.com",
    "aes128-ctr",
    "aes192-ctr",
    "aes256-ctr"
  ];
  if (cpuInfo && cpuInfo.flags && !cpuInfo.flags.aes) {
    if (bindingAvailable)
      DEFAULT_CIPHER.unshift("chacha20-poly1305@openssh.com");
    else
      DEFAULT_CIPHER.push("chacha20-poly1305@openssh.com");
  } else if (bindingAvailable && cpuInfo && cpuInfo.arch === "x86") {
    DEFAULT_CIPHER.splice(4, 0, "chacha20-poly1305@openssh.com");
  } else {
    DEFAULT_CIPHER.push("chacha20-poly1305@openssh.com");
  }
  DEFAULT_CIPHER = DEFAULT_CIPHER.filter(canUseCipher);
  var SUPPORTED_CIPHER = DEFAULT_CIPHER.concat([
    "aes256-cbc",
    "aes192-cbc",
    "aes128-cbc",
    "blowfish-cbc",
    "3des-cbc",
    "aes128-gcm",
    "aes256-gcm",
    "arcfour256",
    "arcfour128",
    "cast128-cbc",
    "arcfour"
  ].filter(canUseCipher));
  var canUseMAC = (() => {
    const hashes = crypto.getHashes();
    return (name) => hashes.includes(MAC_INFO[name].sslName);
  })();
  var DEFAULT_MAC = [
    "hmac-sha2-256-etm@openssh.com",
    "hmac-sha2-512-etm@openssh.com",
    "hmac-sha1-etm@openssh.com",
    "hmac-sha2-256",
    "hmac-sha2-512",
    "hmac-sha1"
  ].filter(canUseMAC);
  var SUPPORTED_MAC = DEFAULT_MAC.concat([
    "hmac-md5",
    "hmac-sha2-256-96",
    "hmac-sha2-512-96",
    "hmac-ripemd160",
    "hmac-sha1-96",
    "hmac-md5-96"
  ].filter(canUseMAC));
  var DEFAULT_COMPRESSION = [
    "none",
    "zlib@openssh.com"
  ];
  var SUPPORTED_COMPRESSION = DEFAULT_COMPRESSION.concat([
    "zlib"
  ]);
  var COMPAT = {
    OLD_EXIT: 1 << 1,
    DYN_RPORT_BUG: 1 << 2,
    BUG_DHGEX_LARGE: 1 << 3,
    IMPLY_RSA_SHA2_SIGALGS: 1 << 4
  };
  module.exports = {
    MESSAGE: {
      DISCONNECT: 1,
      IGNORE: 2,
      UNIMPLEMENTED: 3,
      DEBUG: 4,
      SERVICE_REQUEST: 5,
      SERVICE_ACCEPT: 6,
      EXT_INFO: 7,
      KEXINIT: 20,
      NEWKEYS: 21,
      KEXDH_INIT: 30,
      KEXDH_REPLY: 31,
      KEXDH_GEX_GROUP: 31,
      KEXDH_GEX_INIT: 32,
      KEXDH_GEX_REPLY: 33,
      KEXDH_GEX_REQUEST: 34,
      KEXECDH_INIT: 30,
      KEXECDH_REPLY: 31,
      KEXHYBRID_INIT: 30,
      KEXHYBRID_REPLY: 31,
      USERAUTH_REQUEST: 50,
      USERAUTH_FAILURE: 51,
      USERAUTH_SUCCESS: 52,
      USERAUTH_BANNER: 53,
      USERAUTH_PASSWD_CHANGEREQ: 60,
      USERAUTH_PK_OK: 60,
      USERAUTH_INFO_REQUEST: 60,
      USERAUTH_INFO_RESPONSE: 61,
      GLOBAL_REQUEST: 80,
      REQUEST_SUCCESS: 81,
      REQUEST_FAILURE: 82,
      CHANNEL_OPEN: 90,
      CHANNEL_OPEN_CONFIRMATION: 91,
      CHANNEL_OPEN_FAILURE: 92,
      CHANNEL_WINDOW_ADJUST: 93,
      CHANNEL_DATA: 94,
      CHANNEL_EXTENDED_DATA: 95,
      CHANNEL_EOF: 96,
      CHANNEL_CLOSE: 97,
      CHANNEL_REQUEST: 98,
      CHANNEL_SUCCESS: 99,
      CHANNEL_FAILURE: 100
    },
    DISCONNECT_REASON: {
      HOST_NOT_ALLOWED_TO_CONNECT: 1,
      PROTOCOL_ERROR: 2,
      KEY_EXCHANGE_FAILED: 3,
      RESERVED: 4,
      MAC_ERROR: 5,
      COMPRESSION_ERROR: 6,
      SERVICE_NOT_AVAILABLE: 7,
      PROTOCOL_VERSION_NOT_SUPPORTED: 8,
      HOST_KEY_NOT_VERIFIABLE: 9,
      CONNECTION_LOST: 10,
      BY_APPLICATION: 11,
      TOO_MANY_CONNECTIONS: 12,
      AUTH_CANCELED_BY_USER: 13,
      NO_MORE_AUTH_METHODS_AVAILABLE: 14,
      ILLEGAL_USER_NAME: 15
    },
    DISCONNECT_REASON_STR: undefined,
    CHANNEL_OPEN_FAILURE: {
      ADMINISTRATIVELY_PROHIBITED: 1,
      CONNECT_FAILED: 2,
      UNKNOWN_CHANNEL_TYPE: 3,
      RESOURCE_SHORTAGE: 4
    },
    TERMINAL_MODE: {
      TTY_OP_END: 0,
      VINTR: 1,
      VQUIT: 2,
      VERASE: 3,
      VKILL: 4,
      VEOF: 5,
      VEOL: 6,
      VEOL2: 7,
      VSTART: 8,
      VSTOP: 9,
      VSUSP: 10,
      VDSUSP: 11,
      VREPRINT: 12,
      VWERASE: 13,
      VLNEXT: 14,
      VFLUSH: 15,
      VSWTCH: 16,
      VSTATUS: 17,
      VDISCARD: 18,
      IGNPAR: 30,
      PARMRK: 31,
      INPCK: 32,
      ISTRIP: 33,
      INLCR: 34,
      IGNCR: 35,
      ICRNL: 36,
      IUCLC: 37,
      IXON: 38,
      IXANY: 39,
      IXOFF: 40,
      IMAXBEL: 41,
      ISIG: 50,
      ICANON: 51,
      XCASE: 52,
      ECHO: 53,
      ECHOE: 54,
      ECHOK: 55,
      ECHONL: 56,
      NOFLSH: 57,
      TOSTOP: 58,
      IEXTEN: 59,
      ECHOCTL: 60,
      ECHOKE: 61,
      PENDIN: 62,
      OPOST: 70,
      OLCUC: 71,
      ONLCR: 72,
      OCRNL: 73,
      ONOCR: 74,
      ONLRET: 75,
      CS7: 90,
      CS8: 91,
      PARENB: 92,
      PARODD: 93,
      TTY_OP_ISPEED: 128,
      TTY_OP_OSPEED: 129
    },
    CHANNEL_EXTENDED_DATATYPE: {
      STDERR: 1
    },
    SIGNALS: [
      "ABRT",
      "ALRM",
      "FPE",
      "HUP",
      "ILL",
      "INT",
      "QUIT",
      "SEGV",
      "TERM",
      "USR1",
      "USR2",
      "KILL",
      "PIPE"
    ].reduce((cur, val) => ({ ...cur, [val]: 1 }), {}),
    COMPAT,
    COMPAT_CHECKS: [
      [/^Cisco-1[.]/, COMPAT.BUG_DHGEX_LARGE],
      [/^[0-9.]+$/, COMPAT.OLD_EXIT],
      [/^OpenSSH_5[.][0-9]+/, COMPAT.DYN_RPORT_BUG],
      [/^OpenSSH_7[.]4/, COMPAT.IMPLY_RSA_SHA2_SIGALGS]
    ],
    DEFAULT_KEX,
    SUPPORTED_KEX,
    DEFAULT_SERVER_HOST_KEY,
    SUPPORTED_SERVER_HOST_KEY,
    DEFAULT_CIPHER,
    SUPPORTED_CIPHER,
    DEFAULT_MAC,
    SUPPORTED_MAC,
    DEFAULT_COMPRESSION,
    SUPPORTED_COMPRESSION,
    curve25519Supported,
    eddsaSupported,
    mlkem768x25519Supported,
    poly1305Supported
  };
  module.exports.DISCONNECT_REASON_BY_VALUE = Array.from(Object.entries(module.exports.DISCONNECT_REASON)).reduce((obj, [key, value]) => ({ ...obj, [value]: key }), {});
});

// node_modules/ssh2/lib/protocol/utils.js
var require_utils = __commonJS(function(exports, module) {
  var crypto = __require("crypto");
  var Ber = require_lib().Ber;
  var DISCONNECT_REASON;
  var FastBuffer = Buffer[Symbol.species];
  var TypedArrayFill = Object.getPrototypeOf(Uint8Array.prototype).fill;
  function readUInt32BE(buf, offset) {
    return buf[offset++] * 16777216 + buf[offset++] * 65536 + buf[offset++] * 256 + buf[offset];
  }
  function convertToMpint(buf) {
    let idx = 0;
    let length = buf.length;
    while (buf[idx] === 0) {
      ++idx;
      --length;
    }
    let newBuf;
    if (buf[idx] & 128) {
      newBuf = Buffer.allocUnsafe(1 + length);
      newBuf[0] = 0;
      buf.copy(newBuf, 1, idx);
      buf = newBuf;
    } else if (length !== buf.length) {
      newBuf = Buffer.allocUnsafe(length);
      buf.copy(newBuf, 0, idx);
      buf = newBuf;
    }
    return buf;
  }
  function bufferCopy(src, dest, srcStart, srcEnd, destStart) {
    if (!destStart)
      destStart = 0;
    if (srcEnd > src.length)
      srcEnd = src.length;
    let nb = srcEnd - srcStart;
    const destLeft = dest.length - destStart;
    if (nb > destLeft)
      nb = destLeft;
    dest.set(new Uint8Array(src.buffer, src.byteOffset + srcStart, nb), destStart);
    return nb;
  }
  function bufferSlice(buf, start, end) {
    if (end === undefined)
      end = buf.length;
    return new FastBuffer(buf.buffer, buf.byteOffset + start, end - start);
  }
  function makeBufferParser() {
    let pos = 0;
    let buffer;
    const self2 = {
      init: (buf, start) => {
        buffer = buf;
        pos = typeof start === "number" ? start : 0;
      },
      pos: () => pos,
      length: () => buffer ? buffer.length : 0,
      avail: () => buffer && pos < buffer.length ? buffer.length - pos : 0,
      clear: () => {
        buffer = undefined;
      },
      readUInt32BE: () => {
        if (!buffer || pos + 3 >= buffer.length)
          return;
        return buffer[pos++] * 16777216 + buffer[pos++] * 65536 + buffer[pos++] * 256 + buffer[pos++];
      },
      readUInt64BE: (behavior) => {
        if (!buffer || pos + 7 >= buffer.length)
          return;
        switch (behavior) {
          case "always":
            return BigInt(`0x${buffer.hexSlice(pos, pos += 8)}`);
          case "maybe":
            if (buffer[pos] > 31)
              return BigInt(`0x${buffer.hexSlice(pos, pos += 8)}`);
          default:
            return buffer[pos++] * 72057594037927940 + buffer[pos++] * 281474976710656 + buffer[pos++] * 1099511627776 + buffer[pos++] * 4294967296 + buffer[pos++] * 16777216 + buffer[pos++] * 65536 + buffer[pos++] * 256 + buffer[pos++];
        }
      },
      skip: (n) => {
        if (buffer && n > 0)
          pos += n;
      },
      skipString: () => {
        const len = self2.readUInt32BE();
        if (len === undefined)
          return;
        pos += len;
        return pos <= buffer.length ? len : undefined;
      },
      readByte: () => {
        if (buffer && pos < buffer.length)
          return buffer[pos++];
      },
      readBool: () => {
        if (buffer && pos < buffer.length)
          return !!buffer[pos++];
      },
      readList: () => {
        const list = self2.readString(true);
        if (list === undefined)
          return;
        return list ? list.split(",") : [];
      },
      readString: (dest, maxLen) => {
        if (typeof dest === "number") {
          maxLen = dest;
          dest = undefined;
        }
        const len = self2.readUInt32BE();
        if (len === undefined)
          return;
        if (buffer.length - pos < len || typeof maxLen === "number" && len > maxLen) {
          return;
        }
        if (dest) {
          if (Buffer.isBuffer(dest))
            return bufferCopy(buffer, dest, pos, pos += len);
          return buffer.utf8Slice(pos, pos += len);
        }
        return bufferSlice(buffer, pos, pos += len);
      },
      readRaw: (len) => {
        if (!buffer)
          return;
        if (typeof len !== "number")
          return bufferSlice(buffer, pos, pos += buffer.length - pos);
        if (buffer.length - pos >= len)
          return bufferSlice(buffer, pos, pos += len);
      }
    };
    return self2;
  }
  function makeError(msg, level, fatal) {
    const err = new Error(msg);
    if (typeof level === "boolean") {
      fatal = level;
      err.level = "protocol";
    } else {
      err.level = level || "protocol";
    }
    err.fatal = !!fatal;
    return err;
  }
  function writeUInt32BE(buf, value, offset) {
    buf[offset++] = value >>> 24;
    buf[offset++] = value >>> 16;
    buf[offset++] = value >>> 8;
    buf[offset++] = value;
    return offset;
  }
  var utilBufferParser = makeBufferParser();
  var poly1305Supported = (() => {
    if (typeof crypto.getMacs === "function" && crypto.getMacs().includes("poly1305") && typeof crypto.createMac === "function") {
      try {
        crypto.createMac("poly1305", Buffer.allocUnsafe(32));
        return true;
      } catch {}
    }
    return false;
  })();
  module.exports = {
    bufferCopy,
    bufferSlice,
    convertToMpint,
    FastBuffer,
    bufferFill: (buf, value, start, end) => {
      return TypedArrayFill.call(buf, value, start, end);
    },
    makeError,
    doFatalError: (protocol, msg, level, reason) => {
      let err;
      if (DISCONNECT_REASON === undefined)
        ({ DISCONNECT_REASON } = require_constants());
      if (msg instanceof Error) {
        err = msg;
        if (typeof level !== "number")
          reason = DISCONNECT_REASON.PROTOCOL_ERROR;
        else
          reason = level;
      } else {
        err = makeError(msg, level, true);
      }
      if (typeof reason !== "number")
        reason = DISCONNECT_REASON.PROTOCOL_ERROR;
      protocol.disconnect(reason);
      protocol._destruct();
      protocol._onError(err);
      return Infinity;
    },
    readUInt32BE,
    writeUInt32BE,
    writeUInt32LE: (buf, value, offset) => {
      buf[offset++] = value;
      buf[offset++] = value >>> 8;
      buf[offset++] = value >>> 16;
      buf[offset++] = value >>> 24;
      return offset;
    },
    makeBufferParser,
    bufferParser: makeBufferParser(),
    readString: (buffer, start, dest, maxLen) => {
      if (typeof dest === "number") {
        maxLen = dest;
        dest = undefined;
      }
      if (start === undefined)
        start = 0;
      const left = buffer.length - start;
      if (start < 0 || start >= buffer.length || left < 4)
        return;
      const len = readUInt32BE(buffer, start);
      if (left < 4 + len || typeof maxLen === "number" && len > maxLen)
        return;
      start += 4;
      const end = start + len;
      buffer._pos = end;
      if (dest) {
        if (Buffer.isBuffer(dest))
          return bufferCopy(buffer, dest, start, end);
        return buffer.utf8Slice(start, end);
      }
      return bufferSlice(buffer, start, end);
    },
    sigSSHToASN1: (sig, type) => {
      switch (type) {
        case "ssh-dss": {
          if (sig.length > 40)
            return sig;
          const asnWriter = new Ber.Writer;
          asnWriter.startSequence();
          let r = sig.slice(0, 20);
          let s = sig.slice(20);
          if (r[0] & 128) {
            const rNew = Buffer.allocUnsafe(21);
            rNew[0] = 0;
            r.copy(rNew, 1);
            r = rNew;
          } else if (r[0] === 0 && !(r[1] & 128)) {
            r = r.slice(1);
          }
          if (s[0] & 128) {
            const sNew = Buffer.allocUnsafe(21);
            sNew[0] = 0;
            s.copy(sNew, 1);
            s = sNew;
          } else if (s[0] === 0 && !(s[1] & 128)) {
            s = s.slice(1);
          }
          asnWriter.writeBuffer(r, Ber.Integer);
          asnWriter.writeBuffer(s, Ber.Integer);
          asnWriter.endSequence();
          return asnWriter.buffer;
        }
        case "ecdsa-sha2-nistp256":
        case "ecdsa-sha2-nistp384":
        case "ecdsa-sha2-nistp521": {
          utilBufferParser.init(sig, 0);
          const r = utilBufferParser.readString();
          const s = utilBufferParser.readString();
          utilBufferParser.clear();
          if (r === undefined || s === undefined)
            return;
          const asnWriter = new Ber.Writer;
          asnWriter.startSequence();
          asnWriter.writeBuffer(r, Ber.Integer);
          asnWriter.writeBuffer(s, Ber.Integer);
          asnWriter.endSequence();
          return asnWriter.buffer;
        }
        default:
          return sig;
      }
    },
    convertSignature: (signature, keyType) => {
      switch (keyType) {
        case "ssh-dss": {
          if (signature.length <= 40)
            return signature;
          const asnReader = new Ber.Reader(signature);
          asnReader.readSequence();
          let r = asnReader.readString(Ber.Integer, true);
          let s = asnReader.readString(Ber.Integer, true);
          let rOffset = 0;
          let sOffset = 0;
          if (r.length < 20) {
            const rNew = Buffer.allocUnsafe(20);
            rNew.set(r, 1);
            r = rNew;
            r[0] = 0;
          }
          if (s.length < 20) {
            const sNew = Buffer.allocUnsafe(20);
            sNew.set(s, 1);
            s = sNew;
            s[0] = 0;
          }
          if (r.length > 20 && r[0] === 0)
            rOffset = 1;
          if (s.length > 20 && s[0] === 0)
            sOffset = 1;
          const newSig = Buffer.allocUnsafe(r.length - rOffset + (s.length - sOffset));
          bufferCopy(r, newSig, rOffset, r.length, 0);
          bufferCopy(s, newSig, sOffset, s.length, r.length - rOffset);
          return newSig;
        }
        case "ecdsa-sha2-nistp256":
        case "ecdsa-sha2-nistp384":
        case "ecdsa-sha2-nistp521": {
          if (signature[0] === 0)
            return signature;
          const asnReader = new Ber.Reader(signature);
          asnReader.readSequence();
          let r = asnReader.readString(Ber.Integer, true);
          let s = asnReader.readString(Ber.Integer, true);
          if (r === null || s === null)
            return;
          r = convertToMpint(r);
          s = convertToMpint(s);
          const newSig = Buffer.allocUnsafe(4 + r.length + 4 + s.length);
          writeUInt32BE(newSig, r.length, 0);
          newSig.set(r, 4);
          writeUInt32BE(newSig, s.length, 4 + r.length);
          newSig.set(s, 4 + 4 + r.length);
          return newSig;
        }
      }
      return signature;
    },
    sendPacket: (proto, packet, bypass) => {
      if (!bypass && proto._kexinit !== undefined) {
        if (proto._queue === undefined)
          proto._queue = [];
        proto._queue.push(packet);
        proto._debug && proto._debug("Outbound: ... packet queued");
        return false;
      }
      proto._cipher.encrypt(packet);
      return true;
    },
    poly1305Supported
  };
});

// node_modules/ssh2/lib/protocol/crypto/poly1305.js
var require_poly1305 = __commonJSRetry(function(exports, module) {
  var __filename = "/node_modules/ssh2/lib/protocol/crypto/poly1305.js";
  async function createPoly1305(moduleArg = {}) {
    var Module = moduleArg;
    var _scriptName;
    typeof __filename !== "undefined" && (_scriptName = __filename);
    var fs = __require("node:fs");
    process.argv.slice(2);
    console.log.bind(console);
    var r = console.error.bind(console), t = false;
    function u(a) {
      for (var e = 0, c = a.length, d = new Uint8Array(c), b;e < c; ++e)
        b = a.charCodeAt(e), d[e] = ~b >> 8 & b;
      return d;
    }
    function w() {
      if (!x?.buffer?.resizable) {
        var a = y.buffer;
        x = new Int8Array(a);
        Module.HEAPU8 = z = new Uint8Array(a);
      }
    }
    function A() {
      var a = Module.preRun;
      a && (typeof a === "function" && (a = [a]), B.push(...a));
      for (a = B;a.length > 0; )
        a.shift()(Module);
    }
    function C() {
      var a = Module.postRun;
      a && (typeof a === "function" && (a = [a]), D.push(...a));
      for (a = D;a.length > 0; )
        a.shift()(Module);
    }
    var E;
    async function F(a) {
      return a;
    }
    async function G(a) {
      var e = E;
      try {
        var c = await F(e);
        return await WebAssembly.instantiate(c, a);
      } catch (d) {
        throw r(`failed to asynchronously prepare wasm: ${d}`), a = d, Module.onAbort?.(a), a = `Aborted(${a})`, r(a), t = true, new WebAssembly.RuntimeError(a + ". Build with -sASSERTIONS for more info.");
      }
    }
    async function I(a) {
      return G(a);
    }
    var x, D = [], B = [], z, J = globalThis.TextDecoder && new TextDecoder, K = (a = 0) => {
      var e = z;
      var c = a;
      for (var d = c + NaN;e[c] && !(c >= d); )
        ++c;
      if (c - a > 16 && e.buffer && J)
        return J.decode(e.subarray(a, c));
      for (d = "";a < c; ) {
        var b = e[a++];
        if (b & 128) {
          var h = e[a++] & 63;
          if ((b & 224) == 192)
            d += String.fromCharCode((b & 31) << 6 | h);
          else {
            var q = e[a++] & 63;
            b = (b & 240) == 224 ? (b & 15) << 12 | h << 6 | q : (b & 7) << 18 | h << 12 | q << 6 | e[a++] & 63;
            b < 65536 ? d += String.fromCharCode(b) : (b -= 65536, d += String.fromCharCode(55296 | b >> 10, 56320 | b & 1023));
          }
        } else
          d += String.fromCharCode(b);
      }
      return d;
    }, L = {}, P = (a, e, c, d) => {
      var b = { string: (g) => {
        var l = 0;
        if (g !== null && g !== undefined && g !== 0) {
          for (var f = l = 0;f < g.length; ++f) {
            var k = g.codePointAt(f);
            k <= 127 ? l++ : k <= 2047 ? l += 2 : k <= 65535 ? l += 3 : (l += 4, f++);
          }
          var n = l + 1;
          f = l = M(n);
          k = z;
          if (n > 0) {
            n = f + n - 1;
            for (var v = 0;v < g.length; ++v) {
              var m = g.codePointAt(v);
              if (m <= 127) {
                if (f >= n)
                  break;
                k[f++] = m;
              } else if (m <= 2047) {
                if (f + 1 >= n)
                  break;
                k[f++] = 192 | m >> 6;
                k[f++] = 128 | m & 63;
              } else if (m <= 65535) {
                if (f + 2 >= n)
                  break;
                k[f++] = 224 | m >> 12;
                k[f++] = 128 | m >> 6 & 63;
                k[f++] = 128 | m & 63;
              } else {
                if (f + 3 >= n)
                  break;
                k[f++] = 240 | m >> 18;
                k[f++] = 128 | m >> 12 & 63;
                k[f++] = 128 | m >> 6 & 63;
                k[f++] = 128 | m & 63;
                v++;
              }
            }
            k[f] = 0;
          }
        }
        return l;
      }, array: (g) => {
        var l = M(g.length);
        x.set(g, l);
        return l;
      } };
      a = Module["_" + a];
      var h = [], q = 0;
      if (d)
        for (var p = 0;p < d.length; p++) {
          var H = b[c[p]];
          H ? (q ||= N(), h[p] = H(d[p])) : h[p] = d[p];
        }
      c = a(...h);
      return c = function(g) {
        q && O(q);
        if (e === "string")
          a: {
            var l = g >= 0 && g < 0;
            if (l) {
              var f = L[g];
              if (f != null) {
                g = f;
                break a;
              }
            }
            f = g ? K(g) : "";
            l && (L[g] = f);
            g = f;
          }
        else
          g = e === "boolean" ? !!g : g;
        return g;
      }(c);
    };
    Module.printErr && (r = Module.printErr);
    var Q = Module.preInit;
    if (Q)
      for (typeof Q === "function" && (Module.preInit = Q = [Q]);Q.length > 0; )
        Q.shift()();
    Module.cwrap = (a, e, c, d) => {
      var b = !c || c.every((h) => h === "number" || h === "boolean");
      return e !== "string" && b && !d ? Module["_" + a] : (...h) => P(a, e, c, h);
    };
    var O, M, N, y, R = { a: (a) => {
      var e = z.length;
      a >>>= 0;
      if (a > 2147483648)
        return false;
      for (var c = 1;c <= 4; c *= 2) {
        var d = e * (1 + 0.2 / c);
        d = Math.min(d, a + 100663296);
        a: {
          d = (Math.min(2147483648, Math.ceil(Math.max(a, d) / 65536) * 65536) - y.buffer.byteLength + 65535) / 65536 | 0;
          try {
            y.grow(d);
            w();
            var b = 1;
            break a;
          } catch (h) {}
          b = undefined;
        }
        if (b)
          return true;
      }
      return false;
    } }, S;
    S = await async function() {
      function a(b) {
        b = S = b.exports;
        Module._poly1305_auth = b.c;
        Module._malloc = b.d;
        Module._free = b.e;
        O = b.f;
        M = b.g;
        N = b.h;
        y = b.b;
        w();
        return S;
      }
      var e = { a: R }, c = Module.instantiateWasm;
      if (c)
        return new Promise((b) => {
          c(e, (h) => {
            b(a(h));
          });
        });
      E ??= u(`\x00asm\x01\x00\x00\x00\x01\x1D\x05\`\x01\x01\`\x03\x00\`\x01\x00\`\x00\x01\`\x06\x00\x02\x07\x01\x01a\x01a\x00\x00\x03
	\x00\x01\x01\x02\x00\x03\x00\x02\x04\x05\x07\x01\x01\x02\x02\x06\b\x01\x01A\x04\v\x07\x1D\x07\x01b\x02\x00\x01c\x00	\x01d\x00\x05\x01e\x00\x04\x01f\x00\b\x01g\x00\x07\x01h\x00\x06\f\x01\x01
¾B	T\x02\x01\x01~\x02@A\b(\x02\x00"\x01­ \x00­B\x07|Bøÿÿÿ\x1F|"\x02Bÿÿÿÿ\x0FX\x04@ \x02§"\x00?\x00A\x10tM\r\x01 \x00\x10\x00\r\x01\vA\bA06\x02\x00A\x0F\vA\b \x006\x02\x00 \x01\v¢\x04\x02\x0E~
A\x00A\b \x00-\x00L\x1B!\x16 \x00(\x02\x04"\x17A\x05l­!\x0F \x00(\x02\b"\x18A\x05l­!\r \x00(\x02\f"\x19A\x05l­!\v \x00(\x02\x10"\x1AA\x05l­!	 \x005\x02\x00!\b \x00(\x02$!\x12 \x00(\x02 !\x13 \x00(\x02\x1C!\x14 \x00(\x02\x18!\x15 \x00(\x02\x14!\x11 \x1A­!\x10 \x19­!\x0E \x18­!\f \x17­!
\x03@ \x01(\x00\x03A\x02vAÿÿÿ\x1Fq \x15j­"\x03 \x0E~ \x01(\x00\x00Aÿÿÿ\x1Fq \x11j­"\x04 \x10~| \x01(\x00\x06A\x04vAÿÿÿ\x1Fq \x14j­"\x05 \f~| \x01(\x00	A\x06v \x13j­"\x06 
~| \x12 \x16j \x01(\x00\fA\bvj­"\x07 \b~| \x03 \f~ \x04 \x0E~| \x05 
~| \x06 \b~| \x07 	~| \x03 
~ \x04 \f~| \x05 \b~| \x06 	~| \x07 \v~| \x03 \b~ \x04 
~| \x05 	~| \x06 \v~| \x07 \r~| \x03 	~ \x04 \b~| \x05 \v~| \x06 \r~| \x07 \x0F~|"\x03B\x1ABÿÿÿÿ\x0F|"\x04B\x1ABÿÿÿÿ\x0F|"\x05B\x1ABÿÿÿÿ\x0F|"\x06B\x1ABÿÿÿÿ\x0F|"\x07B\x1A§A\x05l \x03§Aÿÿÿ\x1Fqj"\x11A\x1Av \x04§Aÿÿÿ\x1Fqj!\x15 \x05§Aÿÿÿ\x1Fq!\x14 \x06§Aÿÿÿ\x1Fq!\x13 \x07§Aÿÿÿ\x1Fq!\x12 \x11Aÿÿÿ\x1Fq!\x11 \x01A\x10j!\x01 \x02A\x10k"\x02A\x0FK\r\x00\v \x00 \x126\x02$ \x00 \x136\x02  \x00 \x146\x02\x1C \x00 \x156\x02\x18 \x00 \x116\x02\x14\v¿\x04\x01\b\x02@ \x00(\x028"\x03\x04@ \x00A\x10 \x03k"\x04 \x02 \x02 \x04K\x1B"\x04\x04 \x04A\x03q!
 \x00A<j!\x05A\x00!\x03\x02@ \x04A\x04O\x04@ \x04A|q!\x06\x03@ \x05 \x00(\x028j \x03j \x01 \x03j-\x00\x00:\x00\x00 \x03A\x01r"	 \x05 \x00(\x028jj \x01 	j-\x00\x00:\x00\x00 \x03A\x02r"	 \x05 \x00(\x028jj \x01 	j-\x00\x00:\x00\x00 \x03A\x03r"	 \x05 \x00(\x028jj \x01 	j-\x00\x00:\x00\x00 \x03A\x04j!\x03 \bA\x04j"\b \x06G\r\x00\v 
E\r\x01\v\x03@ \x05 \x00(\x028j \x03j \x01 \x03j-\x00\x00:\x00\x00 \x03A\x01j!\x03 \x07A\x01j"\x07 
G\r\x00\v\v \x00(\x028\x05 \x03\v \x04j"\x036\x028 \x03A\x10I\r\x01 \x00 \x00A<jA\x10\x10\x02 \x00A\x006\x028 \x02 \x04k!\x02 \x01 \x04j!\x01\v \x02A\x10O\x04@ \x00 \x01 \x02Apq"\x03\x10\x02 \x02A\x0Fq!\x02 \x01 \x03j!\x01\v \x02E\r\x00 \x02A\x03q!\x05 \x00A<j!\x04A\x00!\x07A\x00!\x03\x02@ \x02A\x04O\x04@ \x02A\fq!
A\x00!\b\x03@ \x04 \x00(\x028j \x03j \x01 \x03j-\x00\x00:\x00\x00 \x03A\x01r"\x06 \x04 \x00(\x028jj \x01 \x06j-\x00\x00:\x00\x00 \x03A\x02r"\x06 \x04 \x00(\x028jj \x01 \x06j-\x00\x00:\x00\x00 \x03A\x03r"\x06 \x04 \x00(\x028jj \x01 \x06j-\x00\x00:\x00\x00 \x03A\x04j!\x03 \bA\x04j"\b 
G\r\x00\v \x05E\r\x01\v\x03@ \x04 \x00(\x028j \x03j \x01 \x03j-\x00\x00:\x00\x00 \x03A\x01j!\x03 \x07A\x01j"\x07 \x05G\r\x00\v\v \x00 \x00(\x028 \x02j6\x028\v\vß\v\x01\b\x02@ \x00E\r\x00 \x00A\bk"\x03 \x00A\x04k(\x02\x00"\x02Axq"\x00j!\x05\x02@ \x02A\x01q\r\x00 \x02A\x02qE\r\x01 \x03 \x03(\x02\x00"\x04k"\x03A\b(\x02\x00I\r\x01 \x00 \x04j!\x00\x02@\x02@\x02@A\b(\x02\x00 \x03G\x04@ \x03(\x02\f!\x01 \x04Aÿ\x01M\x04@ \x01 \x03(\x02\b"\x02G\r\x02A\bA\b(\x02\x00A~ \x04A\x03vwq6\x02\x00\f\x05\v \x03(\x02\x18!\x07 \x01 \x03G\x04@ \x03(\x02\b"\x02 \x016\x02\f \x01 \x026\x02\b\f\x04\v \x03(\x02\x14"\x02\x04 \x03A\x14j\x05 \x03(\x02\x10"\x02E\r\x03 \x03A\x10j\v!\x04\x03@ \x04!\x06 \x02"\x01A\x14j!\x04 \x01(\x02\x14"\x02\r\x00 \x01A\x10j!\x04 \x01(\x02\x10"\x02\r\x00\v \x06A\x006\x02\x00\f\x03\v \x05(\x02\x04"\x02A\x03qA\x03G\r\x03A\b \x006\x02\x00 \x05 \x02A~q6\x02\x04 \x03 \x00A\x01r6\x02\x04 \x05 \x006\x02\x00\x0F\v \x02 \x016\x02\f \x01 \x026\x02\b\f\x02\vA\x00!\x01\v \x07E\r\x00\x02@ \x03(\x02\x1C"\x04A\x02t"\x02(\x02¸
 \x03F\x04@ \x02A¸
j \x016\x02\x00 \x01\r\x01A\bA\b(\x02\x00A~ \x04wq6\x02\x00\f\x02\v\x02@ \x03 \x07(\x02\x10F\x04@ \x07 \x016\x02\x10\f\x01\v \x07 \x016\x02\x14\v \x01E\r\x01\v \x01 \x076\x02\x18 \x03(\x02\x10"\x02\x04@ \x01 \x026\x02\x10 \x02 \x016\x02\x18\v \x03(\x02\x14"\x02E\r\x00 \x01 \x026\x02\x14 \x02 \x016\x02\x18\v \x03 \x05O\r\x00 \x05(\x02\x04"\x04A\x01qE\r\x00\x02@\x02@\x02@\x02@ \x04A\x02qE\x04@A \b(\x02\x00 \x05F\x04@A \b \x036\x02\x00A\bA\b(\x02\x00 \x00j"\x006\x02\x00 \x03 \x00A\x01r6\x02\x04 \x03A\b(\x02\x00G\r\x06A\bA\x006\x02\x00A\bA\x006\x02\x00\x0F\vA\b(\x02\x00"\x07 \x05F\x04@A\b \x036\x02\x00A\bA\b(\x02\x00 \x00j"\x006\x02\x00 \x03 \x00A\x01r6\x02\x04 \x00 \x03j \x006\x02\x00\x0F\v \x04Axq \x00j!\x00 \x05(\x02\f!\x01 \x04Aÿ\x01M\x04@ \x05(\x02\b"\x02 \x01F\x04@A\bA\b(\x02\x00A~ \x04A\x03vwq6\x02\x00\f\x05\v \x02 \x016\x02\f \x01 \x026\x02\b\f\x04\v \x05(\x02\x18!\b \x01 \x05G\x04@ \x05(\x02\b"\x02 \x016\x02\f \x01 \x026\x02\b\f\x03\v \x05(\x02\x14"\x02\x04 \x05A\x14j\x05 \x05(\x02\x10"\x02E\r\x02 \x05A\x10j\v!\x04\x03@ \x04!\x06 \x02"\x01A\x14j!\x04 \x01(\x02\x14"\x02\r\x00 \x01A\x10j!\x04 \x01(\x02\x10"\x02\r\x00\v \x06A\x006\x02\x00\f\x02\v \x05 \x04A~q6\x02\x04 \x03 \x00A\x01r6\x02\x04 \x00 \x03j \x006\x02\x00\f\x03\vA\x00!\x01\v \bE\r\x00\x02@ \x05(\x02\x1C"\x04A\x02t"\x02(\x02¸
 \x05F\x04@ \x02A¸
j \x016\x02\x00 \x01\r\x01A\bA\b(\x02\x00A~ \x04wq6\x02\x00\f\x02\v\x02@ \x05 \b(\x02\x10F\x04@ \b \x016\x02\x10\f\x01\v \b \x016\x02\x14\v \x01E\r\x01\v \x01 \b6\x02\x18 \x05(\x02\x10"\x02\x04@ \x01 \x026\x02\x10 \x02 \x016\x02\x18\v \x05(\x02\x14"\x02E\r\x00 \x01 \x026\x02\x14 \x02 \x016\x02\x18\v \x03 \x00A\x01r6\x02\x04 \x00 \x03j \x006\x02\x00 \x03 \x07G\r\x00A\b \x006\x02\x00\x0F\v \x00Aÿ\x01M\x04@ \x00Aø\x01qA°\bj!\x02\x02A\b(\x02\x00"\x04A\x01 \x00A\x03vt"\x00qE\x04@A\b \x00 \x04r6\x02\x00 \x02\f\x01\v \x02(\x02\b\v!\x00 \x02 \x036\x02\b \x00 \x036\x02\f \x03 \x026\x02\f \x03 \x006\x02\b\x0F\vA\x1F!\x01 \x00Aÿÿÿ\x07M\x04@ \x00A& \x00A\bvg"\x02kvA\x01q \x02A\x01trA>s!\x01\v \x03 \x016\x02\x1C \x03B\x007\x02\x10 \x01A\x02tA¸
j!\x04\x02\x02@\x02A\b(\x02\x00"\x06A\x01 \x01t"\x02qE\x04@A\b \x02 \x06r6\x02\x00 \x04 \x036\x02\x00A\x18!\x01A\b\f\x01\v \x00A\x19 \x01A\x01vkA\x00 \x01A\x1FG\x1Bt!\x01 \x04(\x02\x00!\x04\x03@ \x04"\x02(\x02\x04Axq \x00F\r\x02 \x01A\x1Dv!\x04 \x01A\x01t!\x01 \x02 \x04A\x04qj"\x06(\x02\x10"\x04\r\x00\v \x06 \x036\x02\x10A\x18!\x01 \x02!\x04A\b\v!\x00 \x03"\x02\f\x01\v \x02(\x02\b"\x04 \x036\x02\f \x02 \x036\x02\bA\x18!\x00A\b!\x01A\x00\v!\x06 \x01 \x03j \x046\x02\x00 \x03 \x026\x02\f \x00 \x03j \x066\x02\x00A¨\bA¨\b(\x02\x00A\x01k"\x00A \x00\x1B6\x02\x00\v\vÉ'\x01\v#\x00A\x10k"
$\x00\x02@\x02@\x02@\x02@\x02@\x02@\x02@\x02@\x02@\x02@\x02@\x02@ \x00Aô\x01M\x04@A\b(\x02\x00"\x04A\x10 \x00A\vjAø\x03q \x00A\vI\x1B"\x06A\x03v"\x00v"\x01A\x03q\x04@\x02@ \x01AsA\x01q \x00j"\x03A\x03t"\x01A°\bj"\x00 \x01(\x02¸\b"\x02(\x02\b"\x05F\x04@A\b \x04A~ \x03wq6\x02\x00\f\x01\v \x05 \x006\x02\f \x00 \x056\x02\b\v \x02A\bj!\x00 \x02 \x01A\x03r6\x02\x04 \x01 \x02j"\x01 \x01(\x02\x04A\x01r6\x02\x04\f\r\v \x06A\b(\x02\x00"\bM\r\x01 \x01\x04@\x02@A\x02 \x00t"\x02A\x00 \x02kr \x01 \x00tqh"\x03A\x03t"\x01A°\bj"\x02 \x01(\x02¸\b"\x00(\x02\b"\x05F\x04@A\b \x04A~ \x03wq"\x046\x02\x00\f\x01\v \x05 \x026\x02\f \x02 \x056\x02\b\v \x00 \x06A\x03r6\x02\x04 \x00 \x06j"\x07 \x01 \x06k"\x05A\x01r6\x02\x04 \x00 \x01j \x056\x02\x00 \b\x04@ \bAxqA°\bj!\x01A\b(\x02\x00!\x02\x02 \x04A\x01 \bA\x03vt"\x03qE\x04@A\b \x03 \x04r6\x02\x00 \x01\f\x01\v \x01(\x02\b\v!\x03 \x01 \x026\x02\b \x03 \x026\x02\f \x02 \x016\x02\f \x02 \x036\x02\b\v \x00A\bj!\x00A\b \x076\x02\x00A\b \x056\x02\x00\f\r\vA\b(\x02\x00"\vE\r\x01 \vhA\x02t(\x02¸
"\x01(\x02\x04Axq \x06k!\x03 \x01!\x02\x03@\x02@ \x01(\x02\x10"\x00E\x04@ \x01(\x02\x14"\x00E\r\x01\v \x00(\x02\x04Axq \x06k"\x01 \x03 \x01 \x03I"\x01\x1B!\x03 \x00 \x02 \x01\x1B!\x02 \x00!\x01\f\x01\v\v \x02(\x02\x18!	 \x02 \x02(\x02\f"\x00G\x04@ \x02(\x02\b"\x01 \x006\x02\f \x00 \x016\x02\b\f\f\v \x02(\x02\x14"\x01\x04 \x02A\x14j\x05 \x02(\x02\x10"\x01E\r\x03 \x02A\x10j\v!\x05\x03@ \x05!\x07 \x01"\x00A\x14j!\x05 \x00(\x02\x14"\x01\r\x00 \x00A\x10j!\x05 \x00(\x02\x10"\x01\r\x00\v \x07A\x006\x02\x00\f\v\vA!\x06 \x00A¿K\r\x00 \x00A\vj"\x01Axq!\x06A\b(\x02\x00"\x07E\r\x00A\x1F!\bA\x00 \x06k!\x03 \x00Aôÿÿ\x07M\x04@ \x06A& \x01A\bvg"\x00kvA\x01q \x00A\x01tkA>j!\b\v\x02@\x02@\x02@ \bA\x02t(\x02¸
"\x01E\x04@A\x00!\x00\f\x01\vA\x00!\x00 \x06A\x19 \bA\x01vkA\x00 \bA\x1FG\x1Bt!\x02\x03@\x02@ \x01(\x02\x04Axq \x06k"\x04 \x03O\r\x00 \x01!\x05 \x04"\x03\r\x00A\x00!\x03 \x01!\x00\f\x03\v \x00 \x01(\x02\x14"\x04 \x04 \x01 \x02A\x1DvA\x04qj(\x02\x10"\x01F\x1B \x00 \x04\x1B!\x00 \x02A\x01t!\x02 \x01\r\x00\v\v \x00 \x05rE\x04@A\x00!\x05A\x02 \bt"\x00A\x00 \x00kr \x07q"\x00E\r\x03 \x00hA\x02t(\x02¸
!\x00\v \x00E\r\x01\v\x03@ \x00(\x02\x04Axq \x06k"\x02 \x03I!\x01 \x02 \x03 \x01\x1B!\x03 \x00 \x05 \x01\x1B!\x05 \x00(\x02\x10"\x01\x04 \x01\x05 \x00(\x02\x14\v"\x00\r\x00\v\v \x05E\r\x00 \x03A\b(\x02\x00 \x06kO\r\x00 \x05(\x02\x18!\b \x05 \x05(\x02\f"\x00G\x04@ \x05(\x02\b"\x01 \x006\x02\f \x00 \x016\x02\b\f
\v \x05(\x02\x14"\x01\x04 \x05A\x14j\x05 \x05(\x02\x10"\x01E\r\x03 \x05A\x10j\v!\x02\x03@ \x02!\x04 \x01"\x00A\x14j!\x02 \x00(\x02\x14"\x01\r\x00 \x00A\x10j!\x02 \x00(\x02\x10"\x01\r\x00\v \x04A\x006\x02\x00\f	\v \x06A\b(\x02\x00"\x05M\x04@A\b(\x02\x00!\x00\x02@ \x05 \x06k"\x01A\x10O\x04@ \x00 \x06j"\x02 \x01A\x01r6\x02\x04 \x00 \x05j \x016\x02\x00 \x00 \x06A\x03r6\x02\x04\f\x01\v \x00 \x05A\x03r6\x02\x04 \x00 \x05j"\x01 \x01(\x02\x04A\x01r6\x02\x04A\x00!\x01A\x00!\x02\vA\b \x016\x02\x00A\b \x026\x02\x00 \x00A\bj!\x00\f\v\v \x06A\b(\x02\x00"\x02I\x04@A\b \x02 \x06k"\x016\x02\x00A \bA \b(\x02\x00"\x00 \x06j"\x026\x02\x00 \x02 \x01A\x01r6\x02\x04 \x00 \x06A\x03r6\x02\x04 \x00A\bj!\x00\f\v\vA\x00!\x00 \x06A/j"\x03\x02Aà\v(\x02\x00\x04@Aè\v(\x02\x00\f\x01\vAì\vB7\x02\x00Aä\vB \x047\x02\x00Aà\v 
A\fjApqAØªÕª\x05s6\x02\x00Aô\vA\x006\x02\x00AÄ\vA\x006\x02\x00A \v"\x01j"\x04A\x00 \x01k"\x07q"\x01 \x06M\r
AÀ\v(\x02\x00"\x05\x04@A¸\v(\x02\x00"\b \x01j"	 \bM\r\v \x05 	I\r\v\vAÄ\v-\x00\x00A\x04q\r\x04\x02@\x02@A \b(\x02\x00"\x05\x04@AÈ\v!\x00\x03@ \x00(\x02\x00"\b \x05M\x04@ \x05 \b \x00(\x02\x04jI\r\x03\v \x00(\x02\b"\x00\r\x00\v\vA\x00\x10\x01"\x02AF\r\x05 \x01!\x04Aä\v(\x02\x00"\x00A\x01k"\x05 \x02q\x04@ \x01 \x02k \x02 \x05jA\x00 \x00kqj!\x04\v \x04 \x06M\r\x05AÀ\v(\x02\x00"\x00\x04@A¸\v(\x02\x00"\x05 \x04j"\x07 \x05M\r\x06 \x00 \x07I\r\x06\v \x04\x10\x01"\x00 \x02G\r\x01\f\x07\v \x04 \x02k \x07q"\x04\x10\x01"\x02 \x00(\x02\x00 \x00(\x02\x04jF\r\x03 \x02!\x00\v\x02@ \x00AF\r\x00 \x04 \x06A0jO\r\x00Aè\v(\x02\x00"\x02 \x03 \x04kjA\x00 \x02kq"\x02\x10\x01AF\r\x04 \x02 \x04j!\x04 \x00!\x02\f\x06\v \x00"\x02AG\r\x05\f\x03\vA\x00!\x00\f\b\vA\x00!\x00\f\x06\v \x02AG\r\x02\vAÄ\vAÄ\v(\x02\x00A\x04r6\x02\x00\v \x01\x10\x01!\x02A\x00\x10\x01!\x00 \x02AF\r\x01 \x00AF\r\x01 \x00 \x02M\r\x01 \x00 \x02k"\x04 \x06A(jM\r\x01\vA¸\vA¸\v(\x02\x00 \x04j"\x006\x02\x00A¼\v(\x02\x00 \x00I\x04@A¼\v \x006\x02\x00\v\x02@\x02@\x02@A \b(\x02\x00"\x03\x04@AÈ\v!\x00\x03@ \x02 \x00(\x02\x00"\x01 \x00(\x02\x04"\x05jF\r\x02 \x00(\x02\b"\x00\r\x00\v\f\x02\vA\b(\x02\x00"\x00A\x00 \x00 \x02M\x1BE\x04@A\b \x026\x02\x00\vA\x00!\x00AÌ\v \x046\x02\x00AÈ\v \x026\x02\x00A¨\bA6\x02\x00A¬\bAà\v(\x02\x006\x02\x00AÔ\vA\x006\x02\x00\x03@ \x00A\x03t"\x01 \x01A°\bj"\x056\x02¸\b \x01 \x056\x02¼\b \x00A\x01j"\x00A G\r\x00\vA\b \x04A(k"\x00A\x00 \x02kA\x07q"\x01k"\x056\x02\x00A \b \x01 \x02j"\x016\x02\x00 \x01 \x05A\x01r6\x02\x04 \x00 \x02jA(6\x02\x04A¤\bAð\v(\x02\x006\x02\x00\f\x02\v \x02 \x03M\r\x00 \x01 \x03K\r\x00 \x00(\x02\fA\bq\r\x00 \x00 \x04 \x05j6\x02\x04A \b \x03A\x00 \x03kA\x07q"\x00j"\x016\x02\x00A\bA\b(\x02\x00 \x04j"\x02 \x00k"\x006\x02\x00 \x01 \x00A\x01r6\x02\x04 \x02 \x03jA(6\x02\x04A¤\bAð\v(\x02\x006\x02\x00\f\x01\vA\b(\x02\x00 \x02K\x04@A\b \x026\x02\x00\v \x02 \x04j!\x05AÈ\v!\x00\x02@\x03@ \x05 \x00(\x02\x00"\x01G\x04@ \x00(\x02\b"\x00\r\x01\f\x02\v\v \x00-\x00\fA\bqE\r\x03\vAÈ\v!\x00\x03@\x02@ \x00(\x02\x00"\x01 \x03M\x04@ \x03 \x01 \x00(\x02\x04j"\x05I\r\x01\v \x00(\x02\b!\x00\f\x01\v\vA\b \x04A(k"\x00A\x00 \x02kA\x07q"\x01k"\x076\x02\x00A \b \x01 \x02j"\x016\x02\x00 \x01 \x07A\x01r6\x02\x04 \x00 \x02jA(6\x02\x04A¤\bAð\v(\x02\x006\x02\x00 \x03 \x05A' \x05kA\x07qjA/k"\x00 \x00 \x03A\x10jI\x1B"\x01A\x1B6\x02\x04 \x01AÐ\v)\x02\x007\x02\x10 \x01AÈ\v)\x02\x007\x02\bAÌ\v \x046\x02\x00AÐ\v \x01A\bj6\x02\x00AÈ\v \x026\x02\x00AÔ\vA\x006\x02\x00 \x01A\x18j!\x00\x03@ \x00A\x076\x02\x04 \x00A\bj \x00A\x04j!\x00 \x05I\r\x00\v \x01 \x03F\r\x00 \x01 \x01(\x02\x04A~q6\x02\x04 \x03 \x01 \x03k"\x02A\x01r6\x02\x04 \x01 \x026\x02\x00\x02 \x02Aÿ\x01M\x04@ \x02Aø\x01qA°\bj!\x00\x02A\b(\x02\x00"\x01A\x01 \x02A\x03vt"\x02qE\x04@A\b \x01 \x02r6\x02\x00 \x00\f\x01\v \x00(\x02\b\v!\x01 \x00 \x036\x02\b \x01 \x036\x02\fA\f!\x02A\b\f\x01\vA\x1F!\x00 \x02Aÿÿÿ\x07M\x04@ \x02A& \x02A\bvg"\x00kvA\x01q \x00A\x01trA>s!\x00\v \x03 \x006\x02\x1C \x03B\x007\x02\x10 \x00A\x02tA¸
j!\x01\x02@\x02@A\b(\x02\x00"\x05A\x01 \x00t"\x04qE\x04@A\b \x04 \x05r6\x02\x00 \x01 \x036\x02\x00\f\x01\v \x02A\x19 \x00A\x01vkA\x00 \x00A\x1FG\x1Bt!\x00 \x01(\x02\x00!\x05\x03@ \x05"\x01(\x02\x04Axq \x02F\r\x02 \x00A\x1Dv!\x05 \x00A\x01t!\x00 \x01 \x05A\x04qj"\x04(\x02\x10"\x05\r\x00\v \x04 \x036\x02\x10\v \x03 \x016\x02\x18A\b!\x02 \x03"\x01!\x00A\f\f\x01\v \x01(\x02\b"\x00 \x036\x02\f \x01 \x036\x02\b \x03 \x006\x02\bA\x00!\x00A\x18!\x02A\f\v \x03j \x016\x02\x00 \x02 \x03j \x006\x02\x00\vA\b(\x02\x00"\x00 \x06M\r\x00A\b \x00 \x06k"\x016\x02\x00A \bA \b(\x02\x00"\x00 \x06j"\x026\x02\x00 \x02 \x01A\x01r6\x02\x04 \x00 \x06A\x03r6\x02\x04 \x00A\bj!\x00\f\x04\vA\bA06\x02\x00A\x00!\x00\f\x03\v \x00 \x026\x02\x00 \x00 \x00(\x02\x04 \x04j6\x02\x04 \x02A\x00 \x02kA\x07qj"\b \x06A\x03r6\x02\x04 \x01A\x00 \x01kA\x07qj"\x04 \x06 \bj"\x03k!\x07\x02@A \b(\x02\x00 \x04F\x04@A \b \x036\x02\x00A\bA\b(\x02\x00 \x07j"\x006\x02\x00 \x03 \x00A\x01r6\x02\x04\f\x01\vA\b(\x02\x00 \x04F\x04@A\b \x036\x02\x00A\bA\b(\x02\x00 \x07j"\x006\x02\x00 \x03 \x00A\x01r6\x02\x04 \x00 \x03j \x006\x02\x00\f\x01\v \x04(\x02\x04"\x00A\x03qA\x01F\x04@ \x00Axq!	 \x04(\x02\f!\x02\x02@ \x00Aÿ\x01M\x04@ \x04(\x02\b"\x01 \x02F\x04@A\bA\b(\x02\x00A~ \x00A\x03vwq6\x02\x00\f\x02\v \x01 \x026\x02\f \x02 \x016\x02\b\f\x01\v \x04(\x02\x18!\x06\x02@ \x02 \x04G\x04@ \x04(\x02\b"\x00 \x026\x02\f \x02 \x006\x02\b\f\x01\v\x02@ \x04(\x02\x14"\x00\x04 \x04A\x14j\x05 \x04(\x02\x10"\x00E\r\x01 \x04A\x10j\v!\x01\x03@ \x01!\x05 \x00"\x02A\x14j!\x01 \x00(\x02\x14"\x00\r\x00 \x02A\x10j!\x01 \x02(\x02\x10"\x00\r\x00\v \x05A\x006\x02\x00\f\x01\vA\x00!\x02\v \x06E\r\x00\x02@ \x04(\x02\x1C"\x00A\x02t"\x01(\x02¸
 \x04F\x04@ \x01A¸
j \x026\x02\x00 \x02\r\x01A\bA\b(\x02\x00A~ \x00wq6\x02\x00\f\x02\v\x02@ \x04 \x06(\x02\x10F\x04@ \x06 \x026\x02\x10\f\x01\v \x06 \x026\x02\x14\v \x02E\r\x01\v \x02 \x066\x02\x18 \x04(\x02\x10"\x00\x04@ \x02 \x006\x02\x10 \x00 \x026\x02\x18\v \x04(\x02\x14"\x00E\r\x00 \x02 \x006\x02\x14 \x00 \x026\x02\x18\v \x07 	j!\x07 \x04 	j"\x04(\x02\x04!\x00\v \x04 \x00A~q6\x02\x04 \x03 \x07A\x01r6\x02\x04 \x03 \x07j \x076\x02\x00 \x07Aÿ\x01M\x04@ \x07Aø\x01qA°\bj!\x00\x02A\b(\x02\x00"\x01A\x01 \x07A\x03vt"\x02qE\x04@A\b \x01 \x02r6\x02\x00 \x00\f\x01\v \x00(\x02\b\v!\x01 \x00 \x036\x02\b \x01 \x036\x02\f \x03 \x006\x02\f \x03 \x016\x02\b\f\x01\vA\x1F!\x02 \x07Aÿÿÿ\x07M\x04@ \x07A& \x07A\bvg"\x00kvA\x01q \x00A\x01trA>s!\x02\v \x03 \x026\x02\x1C \x03B\x007\x02\x10 \x02A\x02tA¸
j!\x00\x02@\x02@A\b(\x02\x00"\x01A\x01 \x02t"\x05qE\x04@A\b \x01 \x05r6\x02\x00 \x00 \x036\x02\x00\f\x01\v \x07A\x19 \x02A\x01vkA\x00 \x02A\x1FG\x1Bt!\x02 \x00(\x02\x00!\x01\x03@ \x01"\x00(\x02\x04Axq \x07F\r\x02 \x02A\x1Dv!\x01 \x02A\x01t!\x02 \x00 \x01A\x04qj"\x05(\x02\x10"\x01\r\x00\v \x05 \x036\x02\x10\v \x03 \x006\x02\x18 \x03 \x036\x02\f \x03 \x036\x02\b\f\x01\v \x00(\x02\b"\x01 \x036\x02\f \x00 \x036\x02\b \x03A\x006\x02\x18 \x03 \x006\x02\f \x03 \x016\x02\b\v \bA\bj!\x00\f\x02\v\x02@ \bE\r\x00\x02@ \x05(\x02\x1C"\x01A\x02t"\x02(\x02¸
 \x05F\x04@ \x02A¸
j \x006\x02\x00 \x00\r\x01A\b \x07A~ \x01wq"\x076\x02\x00\f\x02\v\x02@ \x05 \b(\x02\x10F\x04@ \b \x006\x02\x10\f\x01\v \b \x006\x02\x14\v \x00E\r\x01\v \x00 \b6\x02\x18 \x05(\x02\x10"\x01\x04@ \x00 \x016\x02\x10 \x01 \x006\x02\x18\v \x05(\x02\x14"\x01E\r\x00 \x00 \x016\x02\x14 \x01 \x006\x02\x18\v\x02@ \x03A\x0FM\x04@ \x05 \x03 \x06j"\x00A\x03r6\x02\x04 \x00 \x05j"\x00 \x00(\x02\x04A\x01r6\x02\x04\f\x01\v \x05 \x06A\x03r6\x02\x04 \x05 \x06j"\x04 \x03A\x01r6\x02\x04 \x03 \x04j \x036\x02\x00 \x03Aÿ\x01M\x04@ \x03Aø\x01qA°\bj!\x00\x02A\b(\x02\x00"\x01A\x01 \x03A\x03vt"\x02qE\x04@A\b \x01 \x02r6\x02\x00 \x00\f\x01\v \x00(\x02\b\v!\x01 \x00 \x046\x02\b \x01 \x046\x02\f \x04 \x006\x02\f \x04 \x016\x02\b\f\x01\vA\x1F!\x00 \x03Aÿÿÿ\x07M\x04@ \x03A& \x03A\bvg"\x00kvA\x01q \x00A\x01trA>s!\x00\v \x04 \x006\x02\x1C \x04B\x007\x02\x10 \x00A\x02tA¸
j!\x01\x02@\x02@ \x07A\x01 \x00t"\x02qE\x04@A\b \x02 \x07r6\x02\x00 \x01 \x046\x02\x00 \x04 \x016\x02\x18\f\x01\v \x03A\x19 \x00A\x01vkA\x00 \x00A\x1FG\x1Bt!\x00 \x01(\x02\x00!\x01\x03@ \x01"\x02(\x02\x04Axq \x03F\r\x02 \x00A\x1Dv!\x01 \x00A\x01t!\x00 \x02 \x01A\x04qj"\x07(\x02\x10"\x01\r\x00\v \x07 \x046\x02\x10 \x04 \x026\x02\x18\v \x04 \x046\x02\f \x04 \x046\x02\b\f\x01\v \x02(\x02\b"\x00 \x046\x02\f \x02 \x046\x02\b \x04A\x006\x02\x18 \x04 \x026\x02\f \x04 \x006\x02\b\v \x05A\bj!\x00\f\x01\v\x02@ 	E\r\x00\x02@ \x02(\x02\x1C"\x01A\x02t"\x05(\x02¸
 \x02F\x04@ \x05A¸
j \x006\x02\x00 \x00\r\x01A\b \vA~ \x01wq6\x02\x00\f\x02\v\x02@ \x02 	(\x02\x10F\x04@ 	 \x006\x02\x10\f\x01\v 	 \x006\x02\x14\v \x00E\r\x01\v \x00 	6\x02\x18 \x02(\x02\x10"\x01\x04@ \x00 \x016\x02\x10 \x01 \x006\x02\x18\v \x02(\x02\x14"\x01E\r\x00 \x00 \x016\x02\x14 \x01 \x006\x02\x18\v\x02@ \x03A\x0FM\x04@ \x02 \x03 \x06j"\x00A\x03r6\x02\x04 \x00 \x02j"\x00 \x00(\x02\x04A\x01r6\x02\x04\f\x01\v \x02 \x06A\x03r6\x02\x04 \x02 \x06j"\x05 \x03A\x01r6\x02\x04 \x03 \x05j \x036\x02\x00 \b\x04@ \bAxqA°\bj!\x00A\b(\x02\x00!\x01\x02A\x01 \bA\x03vt"\x07 \x04qE\x04@A\b \x04 \x07r6\x02\x00 \x00\f\x01\v \x00(\x02\b\v!\x04 \x00 \x016\x02\b \x04 \x016\x02\f \x01 \x006\x02\f \x01 \x046\x02\b\vA\b \x056\x02\x00A\b \x036\x02\x00\v \x02A\bj!\x00\v 
A\x10j$\x00 \x00\v\x04\x00#\x00\v\x10\x00#\x00 \x00kApq"\x00$\x00 \x00\v\x06\x00 \x00$\x00\v¸\x05\x02	\x03~#\x00A\x01k"\x06$\x00 \x06 \x05(\x00\x00Aÿÿÿ\x1Fq6\x02\x04 \x06 \x05(\x00\x03A\x02vAþÿ\x1Fq6\x02\b \x06 \x05(\x00\x06A\x04vAÿÿ\x1Fq6\x02\f \x06 \x05(\x00	A\x06vAÿÿÀ\x1Fq6\x02\x10 \x05(\x00\f!\x07 \x06B\x007\x02\x18 \x06B\x007\x02  \x06A\x006\x02( \x06 \x07A\bvAÿÿ?q6\x02\x14 \x06 \x05(\x00\x106\x02, \x06 \x05(\x00\x146\x020 \x06 \x05(\x00\x186\x024 \x05(\x00\x1C!\x05 \x06A\x00:\x00P \x06A\x006\x02< \x06 \x056\x028 \x06A\x04j"\x05 \x01 \x02\x10\x03 \x04\x04@ \x05 \x03 \x04\x10\x03\v \x06A\x04j"\x01(\x028"\x02\x04@ \x01A<j"\x03 \x02jA\x01:\x00\x00\x02@ \x02A\x01jA\x0FK\r\x00A\x0F \x02k"\x04E\r\x00 \x01 \x02jA=jA\x00 \x04ü\v\x00\v \x01A\x01:\x00L \x01 \x03A\x10\x10\x02\v \x015\x024!\x11 \x015\x020!\x0F \x015\x02,!\x10 \x00 \x01(\x02\x14 \x01(\x02$ \x01(\x02  \x01(\x02\x1C \x01(\x02\x18"\x02A\x1Avj"\x03A\x1Avj"\x05A\x1Avj"\x04A\x1AvA\x05lj"\x07Aÿÿÿ\x1Fq"\bA\x05j"	A\x1Av \x02Aÿÿÿ\x1Fq \x07A\x1Avj"\x07j"
A\x1Av \x03Aÿÿÿ\x1Fq"\vj"\fA\x1Av \x05Aÿÿÿ\x1Fq"\x05j"\rA\x1Av \x04Aÿÿÿ\x1Fqj"\x0EA k"\x03A\x1Fu"\x02 \x07q \x03A\x1FvA\x01k"\x07Aÿÿÿ\x1Fq"\x03 
qr"
A\x1At \x03 	q \x02 \bqrr"\b \x01(\x02(j"	6\x00\x00 \x00 \b 	K­ \x10 \x02 \vq \x03 \fqr"\bA\x14t 
A\x06vr­||"\x10>\x00\x04 \x00 \x0F \x02 \x05q \x03 \rqr"\x03A\x0Et \bA\fvr­| \x10B |"\x0F>\x00\b \x00 \x11 \x07 \x0Eq \x02 \x04qrA\bt \x03A\x12vr­| \x0FB |>\x00\f \x01B\x007\x020 \x01B\x007\x02( \x01B\x007\x02  \x01B\x007\x02\x18 \x01B\x007\x02\x10 \x01B\x007\x02\b \x01B\x007\x02\x00 \x06A\x01j$\x00\v\v	\x01\x00A\b\v\x02\x06\x01`);
      var d = await I(e);
      return a(d.instance);
    }();
    await async function() {
      A();
      var a = Module.setStatus;
      a && (a("Running..."), await new Promise((e) => setTimeout(e, 1)), setTimeout(a, 1, ""));
      t || (Module.onRuntimeInitialized?.(), C());
    }();
    return Module;
  }
  if (typeof exports === "object" && typeof module === "object") {
    module.exports = createPoly1305;
    module.exports.default = createPoly1305;
  } else if (typeof define === "function" && define["amd"])
    define([], () => createPoly1305);
});

// node_modules/ssh2/lib/protocol/crypto.js
var require_crypto = __commonJS(function(exports, module) {
  var {
    createCipheriv,
    createDecipheriv,
    createHmac,
    createMac,
    randomFillSync,
    timingSafeEqual
  } = __require("crypto");
  var {
    poly1305Supported,
    readUInt32BE,
    writeUInt32BE
  } = require_utils();
  var FastBuffer = Buffer[Symbol.species];
  var MAX_SEQNO = 2 ** 32 - 1;
  var EMPTY_BUFFER = Buffer.alloc(0);
  var BUF_INT = Buffer.alloc(4);
  var DISCARD_CACHE = new Map;
  var MAX_PACKET_SIZE = 35000;
  var binding;
  var AESGCMCipher;
  var ChaChaPolyCipher;
  var GenericCipher;
  var AESGCMDecipher;
  var ChaChaPolyDecipher;
  var GenericDecipher;
  try {
    binding = __require("./crypto/build/Release/sshcrypto.node");
    ({
      AESGCMCipher,
      ChaChaPolyCipher,
      GenericCipher,
      AESGCMDecipher,
      ChaChaPolyDecipher,
      GenericDecipher
    } = binding);
  } catch {}
  var CIPHER_STREAM = 1 << 0;
  var CIPHER_INFO = (() => {
    function info(sslName, blockLen, keyLen, ivLen, authLen, discardLen, flags) {
      return {
        sslName,
        blockLen,
        keyLen,
        ivLen: ivLen !== 0 || flags & CIPHER_STREAM ? ivLen : blockLen,
        authLen,
        discardLen,
        stream: !!(flags & CIPHER_STREAM)
      };
    }
    return {
      "chacha20-poly1305@openssh.com": info("chacha20", 8, 64, 0, 16, 0, CIPHER_STREAM),
      "aes128-gcm": info("aes-128-gcm", 16, 16, 12, 16, 0, CIPHER_STREAM),
      "aes256-gcm": info("aes-256-gcm", 16, 32, 12, 16, 0, CIPHER_STREAM),
      "aes128-gcm@openssh.com": info("aes-128-gcm", 16, 16, 12, 16, 0, CIPHER_STREAM),
      "aes256-gcm@openssh.com": info("aes-256-gcm", 16, 32, 12, 16, 0, CIPHER_STREAM),
      "aes128-cbc": info("aes-128-cbc", 16, 16, 0, 0, 0, 0),
      "aes192-cbc": info("aes-192-cbc", 16, 24, 0, 0, 0, 0),
      "aes256-cbc": info("aes-256-cbc", 16, 32, 0, 0, 0, 0),
      "rijndael-cbc@lysator.liu.se": info("aes-256-cbc", 16, 32, 0, 0, 0, 0),
      "3des-cbc": info("des-ede3-cbc", 8, 24, 0, 0, 0, 0),
      "blowfish-cbc": info("bf-cbc", 8, 16, 0, 0, 0, 0),
      "idea-cbc": info("idea-cbc", 8, 16, 0, 0, 0, 0),
      "cast128-cbc": info("cast-cbc", 8, 16, 0, 0, 0, 0),
      "aes128-ctr": info("aes-128-ctr", 16, 16, 16, 0, 0, CIPHER_STREAM),
      "aes192-ctr": info("aes-192-ctr", 16, 24, 16, 0, 0, CIPHER_STREAM),
      "aes256-ctr": info("aes-256-ctr", 16, 32, 16, 0, 0, CIPHER_STREAM),
      "3des-ctr": info("des-ede3", 8, 24, 8, 0, 0, CIPHER_STREAM),
      "blowfish-ctr": info("bf-ecb", 8, 16, 8, 0, 0, CIPHER_STREAM),
      "cast128-ctr": info("cast5-ecb", 8, 16, 8, 0, 0, CIPHER_STREAM),
      "arcfour": info("rc4", 8, 16, 0, 0, 1536, CIPHER_STREAM),
      "arcfour128": info("rc4", 8, 16, 0, 0, 1536, CIPHER_STREAM),
      "arcfour256": info("rc4", 8, 32, 0, 0, 1536, CIPHER_STREAM),
      "arcfour512": info("rc4", 8, 64, 0, 0, 1536, CIPHER_STREAM)
    };
  })();
  var MAC_INFO = (() => {
    function info(sslName, len, actualLen, isETM) {
      return {
        sslName,
        len,
        actualLen,
        isETM
      };
    }
    return {
      "hmac-md5": info("md5", 16, 16, false),
      "hmac-md5-96": info("md5", 16, 12, false),
      "hmac-ripemd160": info("ripemd160", 20, 20, false),
      "hmac-sha1": info("sha1", 20, 20, false),
      "hmac-sha1-etm@openssh.com": info("sha1", 20, 20, true),
      "hmac-sha1-96": info("sha1", 20, 12, false),
      "hmac-sha2-256": info("sha256", 32, 32, false),
      "hmac-sha2-256-etm@openssh.com": info("sha256", 32, 32, true),
      "hmac-sha2-256-96": info("sha256", 32, 12, false),
      "hmac-sha2-512": info("sha512", 64, 64, false),
      "hmac-sha2-512-etm@openssh.com": info("sha512", 64, 64, true),
      "hmac-sha2-512-96": info("sha512", 64, 12, false)
    };
  })();

  class NullCipher {
    constructor(seqno, onWrite) {
      this.outSeqno = seqno;
      this._onWrite = onWrite;
      this._dead = false;
    }
    free() {
      this._dead = true;
    }
    allocPacket(payloadLen) {
      let pktLen = 4 + 1 + payloadLen;
      let padLen = 8 - (pktLen & 8 - 1);
      if (padLen < 4)
        padLen += 8;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      this._onWrite(packet);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }
  var POLY1305_ZEROS = Buffer.alloc(32);
  var POLY1305_WASM_MODULE;
  var POLY1305_RESULT_MALLOC;
  var poly1305_auth;

  class ChaChaPolyCipherNative {
    constructor(config) {
      const enc = config.outbound;
      this.outSeqno = enc.seqno;
      this._onWrite = enc.onWrite;
      this._encKeyMain = enc.cipherKey.slice(0, 32);
      this._encKeyPktLen = enc.cipherKey.slice(32);
      this._dead = false;
      this._iv = Buffer.alloc(16);
    }
    free() {
      this._dead = true;
    }
    allocPacket(payloadLen) {
      let pktLen = 4 + 1 + payloadLen;
      let padLen = 8 - (pktLen - 4 & 8 - 1);
      if (padLen < 4)
        padLen += 8;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      this._iv[0] = 0;
      writeUInt32BE(this._iv, this.outSeqno, 12);
      const polyKey = createCipheriv("chacha20", this._encKeyMain, this._iv).update(POLY1305_ZEROS);
      const pktLenEnc = createCipheriv("chacha20", this._encKeyPktLen, this._iv).update(packet.slice(0, 4));
      this._onWrite(pktLenEnc);
      this._iv[0] = 1;
      const payloadEnc = createCipheriv("chacha20", this._encKeyMain, this._iv).update(packet.slice(4));
      this._onWrite(payloadEnc);
      let mac;
      if (poly1305Supported) {
        mac = createMac("poly1305", polyKey).update(pktLenEnc).update(payloadEnc).final();
      } else {
        poly1305_auth(POLY1305_RESULT_MALLOC, pktLenEnc, pktLenEnc.length, payloadEnc, payloadEnc.length, polyKey);
        mac = Buffer.allocUnsafe(16);
        mac.set(new Uint8Array(POLY1305_WASM_MODULE.HEAPU8.buffer, POLY1305_RESULT_MALLOC, 16), 0);
      }
      this._onWrite(mac);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }

  class ChaChaPolyCipherBinding {
    constructor(config) {
      const enc = config.outbound;
      this.outSeqno = enc.seqno;
      this._onWrite = enc.onWrite;
      this._instance = new ChaChaPolyCipher(enc.cipherKey);
      this._dead = false;
    }
    free() {
      this._dead = true;
      this._instance.free();
    }
    allocPacket(payloadLen) {
      let pktLen = 4 + 1 + payloadLen;
      let padLen = 8 - (pktLen - 4 & 8 - 1);
      if (padLen < 4)
        padLen += 8;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen + 16);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      this._instance.encrypt(packet, this.outSeqno);
      this._onWrite(packet);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }

  class AESGCMCipherNative {
    constructor(config) {
      const enc = config.outbound;
      this.outSeqno = enc.seqno;
      this._onWrite = enc.onWrite;
      this._encSSLName = enc.cipherInfo.sslName;
      this._encKey = enc.cipherKey;
      this._encIV = enc.cipherIV;
      this._dead = false;
    }
    free() {
      this._dead = true;
    }
    allocPacket(payloadLen) {
      let pktLen = 4 + 1 + payloadLen;
      let padLen = 16 - (pktLen - 4 & 16 - 1);
      if (padLen < 4)
        padLen += 16;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      const cipher = createCipheriv(this._encSSLName, this._encKey, this._encIV);
      cipher.setAutoPadding(false);
      const lenData = packet.slice(0, 4);
      cipher.setAAD(lenData);
      this._onWrite(lenData);
      const encrypted = cipher.update(packet.slice(4));
      this._onWrite(encrypted);
      const final = cipher.final();
      if (final.length)
        this._onWrite(final);
      const tag = cipher.getAuthTag();
      this._onWrite(tag);
      ivIncrement(this._encIV);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }

  class AESGCMCipherBinding {
    constructor(config) {
      const enc = config.outbound;
      this.outSeqno = enc.seqno;
      this._onWrite = enc.onWrite;
      this._instance = new AESGCMCipher(enc.cipherInfo.sslName, enc.cipherKey, enc.cipherIV);
      this._dead = false;
    }
    free() {
      this._dead = true;
      this._instance.free();
    }
    allocPacket(payloadLen) {
      let pktLen = 4 + 1 + payloadLen;
      let padLen = 16 - (pktLen - 4 & 16 - 1);
      if (padLen < 4)
        padLen += 16;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen + 16);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      this._instance.encrypt(packet);
      this._onWrite(packet);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }

  class GenericCipherNative {
    constructor(config) {
      const enc = config.outbound;
      this.outSeqno = enc.seqno;
      this._onWrite = enc.onWrite;
      this._encBlockLen = enc.cipherInfo.blockLen;
      this._cipherInstance = createCipheriv(enc.cipherInfo.sslName, enc.cipherKey, enc.cipherIV);
      this._macSSLName = enc.macInfo.sslName;
      this._macKey = enc.macKey;
      this._macActualLen = enc.macInfo.actualLen;
      this._macETM = enc.macInfo.isETM;
      this._aadLen = this._macETM ? 4 : 0;
      this._dead = false;
      const discardLen = enc.cipherInfo.discardLen;
      if (discardLen) {
        let discard = DISCARD_CACHE.get(discardLen);
        if (discard === undefined) {
          discard = Buffer.alloc(discardLen);
          DISCARD_CACHE.set(discardLen, discard);
        }
        this._cipherInstance.update(discard);
      }
    }
    free() {
      this._dead = true;
    }
    allocPacket(payloadLen) {
      const blockLen = this._encBlockLen;
      let pktLen = 4 + 1 + payloadLen;
      let padLen = blockLen - (pktLen - this._aadLen & blockLen - 1);
      if (padLen < 4)
        padLen += blockLen;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      let mac;
      if (this._macETM) {
        const lenBytes = new Uint8Array(packet.buffer, packet.byteOffset, 4);
        const encrypted = this._cipherInstance.update(new Uint8Array(packet.buffer, packet.byteOffset + 4, packet.length - 4));
        this._onWrite(lenBytes);
        this._onWrite(encrypted);
        mac = createHmac(this._macSSLName, this._macKey);
        writeUInt32BE(BUF_INT, this.outSeqno, 0);
        mac.update(BUF_INT);
        mac.update(lenBytes);
        mac.update(encrypted);
      } else {
        const encrypted = this._cipherInstance.update(packet);
        this._onWrite(encrypted);
        mac = createHmac(this._macSSLName, this._macKey);
        writeUInt32BE(BUF_INT, this.outSeqno, 0);
        mac.update(BUF_INT);
        mac.update(packet);
      }
      let digest = mac.digest();
      if (digest.length > this._macActualLen)
        digest = digest.slice(0, this._macActualLen);
      this._onWrite(digest);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }

  class GenericCipherBinding {
    constructor(config) {
      const enc = config.outbound;
      this.outSeqno = enc.seqno;
      this._onWrite = enc.onWrite;
      this._encBlockLen = enc.cipherInfo.blockLen;
      this._macLen = enc.macInfo.len;
      this._macActualLen = enc.macInfo.actualLen;
      this._aadLen = enc.macInfo.isETM ? 4 : 0;
      this._instance = new GenericCipher(enc.cipherInfo.sslName, enc.cipherKey, enc.cipherIV, enc.macInfo.sslName, enc.macKey, enc.macInfo.isETM);
      this._dead = false;
    }
    free() {
      this._dead = true;
      this._instance.free();
    }
    allocPacket(payloadLen) {
      const blockLen = this._encBlockLen;
      let pktLen = 4 + 1 + payloadLen;
      let padLen = blockLen - (pktLen - this._aadLen & blockLen - 1);
      if (padLen < 4)
        padLen += blockLen;
      pktLen += padLen;
      const packet = Buffer.allocUnsafe(pktLen + this._macLen);
      writeUInt32BE(packet, pktLen - 4, 0);
      packet[4] = padLen;
      randomFillSync(packet, 5 + payloadLen, padLen);
      return packet;
    }
    encrypt(packet) {
      if (this._dead)
        return;
      this._instance.encrypt(packet, this.outSeqno);
      if (this._macActualLen < this._macLen) {
        packet = new FastBuffer(packet.buffer, packet.byteOffset, packet.length - (this._macLen - this._macActualLen));
      }
      this._onWrite(packet);
      this.outSeqno = this.outSeqno + 1 >>> 0;
    }
  }

  class NullDecipher {
    constructor(seqno, onPayload) {
      this.inSeqno = seqno;
      this._onPayload = onPayload;
      this._len = 0;
      this._lenBytes = 0;
      this._packet = null;
      this._packetPos = 0;
    }
    free() {}
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._lenBytes < 4) {
          let nb = Math.min(4 - this._lenBytes, dataLen - p);
          this._lenBytes += nb;
          while (nb--)
            this._len = (this._len << 8) + data[p++];
          if (this._lenBytes < 4)
            return;
          if (this._len > MAX_PACKET_SIZE || this._len < 8 || (4 + this._len & 7) !== 0) {
            throw new Error("Bad packet length");
          }
          if (p >= dataLen)
            return;
        }
        if (this._packetPos < this._len) {
          const nb = Math.min(this._len - this._packetPos, dataLen - p);
          let chunk;
          if (p !== 0 || nb !== dataLen)
            chunk = new Uint8Array(data.buffer, data.byteOffset + p, nb);
          else
            chunk = data;
          if (nb === this._len) {
            this._packet = chunk;
          } else {
            if (!this._packet)
              this._packet = Buffer.allocUnsafe(this._len);
            this._packet.set(chunk, this._packetPos);
          }
          p += nb;
          this._packetPos += nb;
          if (this._packetPos < this._len)
            return;
        }
        const payload = !this._packet ? EMPTY_BUFFER : new FastBuffer(this._packet.buffer, this._packet.byteOffset + 1, this._packet.length - this._packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        this._len = 0;
        this._lenBytes = 0;
        this._packet = null;
        this._packetPos = 0;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }

  class ChaChaPolyDecipherNative {
    constructor(config) {
      const dec = config.inbound;
      this.inSeqno = dec.seqno;
      this._onPayload = dec.onPayload;
      this._decKeyMain = dec.decipherKey.slice(0, 32);
      this._decKeyPktLen = dec.decipherKey.slice(32);
      this._len = 0;
      this._lenBuf = Buffer.alloc(4);
      this._lenPos = 0;
      this._packet = null;
      this._pktLen = 0;
      this._mac = Buffer.allocUnsafe(16);
      this._macPos = 0;
      this._iv = Buffer.alloc(16);
      this._calcMac = poly1305Supported ? null : Buffer.allocUnsafe(16);
    }
    free() {}
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._lenPos < 4) {
          let nb = Math.min(4 - this._lenPos, dataLen - p);
          while (nb--)
            this._lenBuf[this._lenPos++] = data[p++];
          if (this._lenPos < 4)
            return;
          this._iv[0] = 0;
          writeUInt32BE(this._iv, this.inSeqno, 12);
          const decLenBytes = createDecipheriv("chacha20", this._decKeyPktLen, this._iv).update(this._lenBuf);
          this._len = readUInt32BE(decLenBytes, 0);
          if (this._len > MAX_PACKET_SIZE || this._len < 8 || (this._len & 7) !== 0) {
            throw new Error("Bad packet length");
          }
        }
        if (this._pktLen < this._len) {
          if (p >= dataLen)
            return;
          const nb = Math.min(this._len - this._pktLen, dataLen - p);
          let encrypted;
          if (p !== 0 || nb !== dataLen)
            encrypted = new Uint8Array(data.buffer, data.byteOffset + p, nb);
          else
            encrypted = data;
          if (nb === this._len) {
            this._packet = encrypted;
          } else {
            if (!this._packet)
              this._packet = Buffer.allocUnsafe(this._len);
            this._packet.set(encrypted, this._pktLen);
          }
          p += nb;
          this._pktLen += nb;
          if (this._pktLen < this._len || p >= dataLen)
            return;
        }
        {
          const nb = Math.min(16 - this._macPos, dataLen - p);
          if (p !== 0 || nb !== dataLen) {
            this._mac.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._macPos);
          } else {
            this._mac.set(data, this._macPos);
          }
          p += nb;
          this._macPos += nb;
          if (this._macPos < 16)
            return;
        }
        this._iv[0] = 0;
        writeUInt32BE(this._iv, this.inSeqno, 12);
        const polyKey = createCipheriv("chacha20", this._decKeyMain, this._iv).update(POLY1305_ZEROS);
        let calcMac;
        if (poly1305Supported) {
          calcMac = createMac("poly1305", polyKey).update(this._lenBuf).update(this._packet).final();
        } else {
          poly1305_auth(POLY1305_RESULT_MALLOC, this._lenBuf, this._lenBuf.length, this._packet, this._packet.length, polyKey);
          this._calcMac.set(new Uint8Array(POLY1305_WASM_MODULE.HEAPU8.buffer, POLY1305_RESULT_MALLOC, 16), 0);
          calcMac = this._calcMac;
        }
        if (!timingSafeEqual(calcMac, this._mac))
          throw new Error("Invalid MAC");
        this._iv[0] = 1;
        const packet = createDecipheriv("chacha20", this._decKeyMain, this._iv).update(this._packet);
        const payload = new FastBuffer(packet.buffer, packet.byteOffset + 1, packet.length - packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        this._len = 0;
        this._lenPos = 0;
        this._packet = null;
        this._pktLen = 0;
        this._macPos = 0;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }

  class ChaChaPolyDecipherBinding {
    constructor(config) {
      const dec = config.inbound;
      this.inSeqno = dec.seqno;
      this._onPayload = dec.onPayload;
      this._instance = new ChaChaPolyDecipher(dec.decipherKey);
      this._len = 0;
      this._lenBuf = Buffer.alloc(4);
      this._lenPos = 0;
      this._packet = null;
      this._pktLen = 0;
      this._mac = Buffer.allocUnsafe(16);
      this._macPos = 0;
    }
    free() {
      this._instance.free();
    }
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._lenPos < 4) {
          let nb = Math.min(4 - this._lenPos, dataLen - p);
          while (nb--)
            this._lenBuf[this._lenPos++] = data[p++];
          if (this._lenPos < 4)
            return;
          this._len = this._instance.decryptLen(this._lenBuf, this.inSeqno);
          if (this._len > MAX_PACKET_SIZE || this._len < 8 || (this._len & 7) !== 0) {
            throw new Error("Bad packet length");
          }
          if (p >= dataLen)
            return;
        }
        if (this._pktLen < this._len) {
          const nb = Math.min(this._len - this._pktLen, dataLen - p);
          let encrypted;
          if (p !== 0 || nb !== dataLen)
            encrypted = new Uint8Array(data.buffer, data.byteOffset + p, nb);
          else
            encrypted = data;
          if (nb === this._len) {
            this._packet = encrypted;
          } else {
            if (!this._packet)
              this._packet = Buffer.allocUnsafe(this._len);
            this._packet.set(encrypted, this._pktLen);
          }
          p += nb;
          this._pktLen += nb;
          if (this._pktLen < this._len || p >= dataLen)
            return;
        }
        {
          const nb = Math.min(16 - this._macPos, dataLen - p);
          if (p !== 0 || nb !== dataLen) {
            this._mac.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._macPos);
          } else {
            this._mac.set(data, this._macPos);
          }
          p += nb;
          this._macPos += nb;
          if (this._macPos < 16)
            return;
        }
        this._instance.decrypt(this._packet, this._mac, this.inSeqno);
        const payload = new FastBuffer(this._packet.buffer, this._packet.byteOffset + 1, this._packet.length - this._packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        this._len = 0;
        this._lenPos = 0;
        this._packet = null;
        this._pktLen = 0;
        this._macPos = 0;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }

  class AESGCMDecipherNative {
    constructor(config) {
      const dec = config.inbound;
      this.inSeqno = dec.seqno;
      this._onPayload = dec.onPayload;
      this._decipherInstance = null;
      this._decipherSSLName = dec.decipherInfo.sslName;
      this._decipherKey = dec.decipherKey;
      this._decipherIV = dec.decipherIV;
      this._len = 0;
      this._lenBytes = 0;
      this._packet = null;
      this._packetPos = 0;
      this._pktLen = 0;
      this._tag = Buffer.allocUnsafe(16);
      this._tagPos = 0;
    }
    free() {}
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._lenBytes < 4) {
          let nb = Math.min(4 - this._lenBytes, dataLen - p);
          this._lenBytes += nb;
          while (nb--)
            this._len = (this._len << 8) + data[p++];
          if (this._lenBytes < 4)
            return;
          if (this._len + 20 > MAX_PACKET_SIZE || this._len < 16 || (this._len & 15) !== 0) {
            throw new Error("Bad packet length");
          }
          this._decipherInstance = createDecipheriv(this._decipherSSLName, this._decipherKey, this._decipherIV);
          this._decipherInstance.setAutoPadding(false);
          this._decipherInstance.setAAD(intToBytes(this._len));
        }
        if (this._pktLen < this._len) {
          if (p >= dataLen)
            return;
          const nb = Math.min(this._len - this._pktLen, dataLen - p);
          let decrypted;
          if (p !== 0 || nb !== dataLen) {
            decrypted = this._decipherInstance.update(new Uint8Array(data.buffer, data.byteOffset + p, nb));
          } else {
            decrypted = this._decipherInstance.update(data);
          }
          if (decrypted.length) {
            if (nb === this._len) {
              this._packet = decrypted;
            } else {
              if (!this._packet)
                this._packet = Buffer.allocUnsafe(this._len);
              this._packet.set(decrypted, this._packetPos);
            }
            this._packetPos += decrypted.length;
          }
          p += nb;
          this._pktLen += nb;
          if (this._pktLen < this._len || p >= dataLen)
            return;
        }
        {
          const nb = Math.min(16 - this._tagPos, dataLen - p);
          if (p !== 0 || nb !== dataLen) {
            this._tag.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._tagPos);
          } else {
            this._tag.set(data, this._tagPos);
          }
          p += nb;
          this._tagPos += nb;
          if (this._tagPos < 16)
            return;
        }
        {
          this._decipherInstance.setAuthTag(this._tag);
          const decrypted = this._decipherInstance.final();
          if (decrypted.length) {
            if (this._packet)
              this._packet.set(decrypted, this._packetPos);
            else
              this._packet = decrypted;
          }
        }
        const payload = !this._packet ? EMPTY_BUFFER : new FastBuffer(this._packet.buffer, this._packet.byteOffset + 1, this._packet.length - this._packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        ivIncrement(this._decipherIV);
        this._len = 0;
        this._lenBytes = 0;
        this._packet = null;
        this._packetPos = 0;
        this._pktLen = 0;
        this._tagPos = 0;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }

  class AESGCMDecipherBinding {
    constructor(config) {
      const dec = config.inbound;
      this.inSeqno = dec.seqno;
      this._onPayload = dec.onPayload;
      this._instance = new AESGCMDecipher(dec.decipherInfo.sslName, dec.decipherKey, dec.decipherIV);
      this._len = 0;
      this._lenBytes = 0;
      this._packet = null;
      this._pktLen = 0;
      this._tag = Buffer.allocUnsafe(16);
      this._tagPos = 0;
    }
    free() {}
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._lenBytes < 4) {
          let nb = Math.min(4 - this._lenBytes, dataLen - p);
          this._lenBytes += nb;
          while (nb--)
            this._len = (this._len << 8) + data[p++];
          if (this._lenBytes < 4)
            return;
          if (this._len + 20 > MAX_PACKET_SIZE || this._len < 16 || (this._len & 15) !== 0) {
            throw new Error(`Bad packet length: ${this._len}`);
          }
        }
        if (this._pktLen < this._len) {
          if (p >= dataLen)
            return;
          const nb = Math.min(this._len - this._pktLen, dataLen - p);
          let encrypted;
          if (p !== 0 || nb !== dataLen)
            encrypted = new Uint8Array(data.buffer, data.byteOffset + p, nb);
          else
            encrypted = data;
          if (nb === this._len) {
            this._packet = encrypted;
          } else {
            if (!this._packet)
              this._packet = Buffer.allocUnsafe(this._len);
            this._packet.set(encrypted, this._pktLen);
          }
          p += nb;
          this._pktLen += nb;
          if (this._pktLen < this._len || p >= dataLen)
            return;
        }
        {
          const nb = Math.min(16 - this._tagPos, dataLen - p);
          if (p !== 0 || nb !== dataLen) {
            this._tag.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._tagPos);
          } else {
            this._tag.set(data, this._tagPos);
          }
          p += nb;
          this._tagPos += nb;
          if (this._tagPos < 16)
            return;
        }
        this._instance.decrypt(this._packet, this._len, this._tag);
        const payload = new FastBuffer(this._packet.buffer, this._packet.byteOffset + 1, this._packet.length - this._packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        this._len = 0;
        this._lenBytes = 0;
        this._packet = null;
        this._pktLen = 0;
        this._tagPos = 0;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }

  class GenericDecipherNative {
    constructor(config) {
      const dec = config.inbound;
      this.inSeqno = dec.seqno;
      this._onPayload = dec.onPayload;
      this._decipherInstance = createDecipheriv(dec.decipherInfo.sslName, dec.decipherKey, dec.decipherIV);
      this._decipherInstance.setAutoPadding(false);
      this._block = Buffer.allocUnsafe(dec.macInfo.isETM ? 4 : dec.decipherInfo.blockLen);
      this._blockSize = dec.decipherInfo.blockLen;
      this._blockPos = 0;
      this._len = 0;
      this._packet = null;
      this._packetPos = 0;
      this._pktLen = 0;
      this._mac = Buffer.allocUnsafe(dec.macInfo.actualLen);
      this._macPos = 0;
      this._macSSLName = dec.macInfo.sslName;
      this._macKey = dec.macKey;
      this._macActualLen = dec.macInfo.actualLen;
      this._macETM = dec.macInfo.isETM;
      this._macInstance = null;
      const discardLen = dec.decipherInfo.discardLen;
      if (discardLen) {
        let discard = DISCARD_CACHE.get(discardLen);
        if (discard === undefined) {
          discard = Buffer.alloc(discardLen);
          DISCARD_CACHE.set(discardLen, discard);
        }
        this._decipherInstance.update(discard);
      }
    }
    free() {}
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._blockPos < this._block.length) {
          const nb = Math.min(this._block.length - this._blockPos, dataLen - p);
          if (p !== 0 || nb !== dataLen || nb < data.length) {
            this._block.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._blockPos);
          } else {
            this._block.set(data, this._blockPos);
          }
          p += nb;
          this._blockPos += nb;
          if (this._blockPos < this._block.length)
            return;
          let decrypted;
          let need;
          if (this._macETM) {
            this._len = need = readUInt32BE(this._block, 0);
          } else {
            decrypted = this._decipherInstance.update(this._block);
            this._len = readUInt32BE(decrypted, 0);
            need = 4 + this._len - this._blockSize;
          }
          if (this._len > MAX_PACKET_SIZE || this._len < 5 || (need & this._blockSize - 1) !== 0) {
            throw new Error("Bad packet length");
          }
          this._macInstance = createHmac(this._macSSLName, this._macKey);
          writeUInt32BE(BUF_INT, this.inSeqno, 0);
          this._macInstance.update(BUF_INT);
          if (this._macETM) {
            this._macInstance.update(this._block);
          } else {
            this._macInstance.update(new Uint8Array(decrypted.buffer, decrypted.byteOffset, 4));
            this._pktLen = decrypted.length - 4;
            this._packetPos = this._pktLen;
            this._packet = Buffer.allocUnsafe(this._len);
            this._packet.set(new Uint8Array(decrypted.buffer, decrypted.byteOffset + 4, this._packetPos), 0);
          }
          if (p >= dataLen)
            return;
        }
        if (this._pktLen < this._len) {
          const nb = Math.min(this._len - this._pktLen, dataLen - p);
          let encrypted;
          if (p !== 0 || nb !== dataLen)
            encrypted = new Uint8Array(data.buffer, data.byteOffset + p, nb);
          else
            encrypted = data;
          if (this._macETM)
            this._macInstance.update(encrypted);
          const decrypted = this._decipherInstance.update(encrypted);
          if (decrypted.length) {
            if (nb === this._len) {
              this._packet = decrypted;
            } else {
              if (!this._packet)
                this._packet = Buffer.allocUnsafe(this._len);
              this._packet.set(decrypted, this._packetPos);
            }
            this._packetPos += decrypted.length;
          }
          p += nb;
          this._pktLen += nb;
          if (this._pktLen < this._len || p >= dataLen)
            return;
        }
        {
          const nb = Math.min(this._macActualLen - this._macPos, dataLen - p);
          if (p !== 0 || nb !== dataLen) {
            this._mac.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._macPos);
          } else {
            this._mac.set(data, this._macPos);
          }
          p += nb;
          this._macPos += nb;
          if (this._macPos < this._macActualLen)
            return;
        }
        if (!this._macETM)
          this._macInstance.update(this._packet);
        let calculated = this._macInstance.digest();
        if (this._macActualLen < calculated.length) {
          calculated = new Uint8Array(calculated.buffer, calculated.byteOffset, this._macActualLen);
        }
        if (!timingSafeEquals(calculated, this._mac))
          throw new Error("Invalid MAC");
        const payload = new FastBuffer(this._packet.buffer, this._packet.byteOffset + 1, this._packet.length - this._packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        this._blockPos = 0;
        this._len = 0;
        this._packet = null;
        this._packetPos = 0;
        this._pktLen = 0;
        this._macPos = 0;
        this._macInstance = null;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }

  class GenericDecipherBinding {
    constructor(config) {
      const dec = config.inbound;
      this.inSeqno = dec.seqno;
      this._onPayload = dec.onPayload;
      this._instance = new GenericDecipher(dec.decipherInfo.sslName, dec.decipherKey, dec.decipherIV, dec.macInfo.sslName, dec.macKey, dec.macInfo.isETM, dec.macInfo.actualLen);
      this._block = Buffer.allocUnsafe(dec.macInfo.isETM || dec.decipherInfo.stream ? 4 : dec.decipherInfo.blockLen);
      this._blockPos = 0;
      this._len = 0;
      this._packet = null;
      this._pktLen = 0;
      this._mac = Buffer.allocUnsafe(dec.macInfo.actualLen);
      this._macPos = 0;
      this._macActualLen = dec.macInfo.actualLen;
      this._macETM = dec.macInfo.isETM;
    }
    free() {
      this._instance.free();
    }
    decrypt(data, p, dataLen) {
      while (p < dataLen) {
        if (this._blockPos < this._block.length) {
          const nb = Math.min(this._block.length - this._blockPos, dataLen - p);
          if (p !== 0 || nb !== dataLen || nb < data.length) {
            this._block.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._blockPos);
          } else {
            this._block.set(data, this._blockPos);
          }
          p += nb;
          this._blockPos += nb;
          if (this._blockPos < this._block.length)
            return;
          let need;
          if (this._macETM) {
            this._len = need = readUInt32BE(this._block, 0);
          } else {
            this._instance.decryptBlock(this._block);
            this._len = readUInt32BE(this._block, 0);
            need = 4 + this._len - this._block.length;
          }
          if (this._len > MAX_PACKET_SIZE || this._len < 5 || (need & this._block.length - 1) !== 0) {
            throw new Error("Bad packet length");
          }
          if (!this._macETM) {
            this._pktLen = this._block.length - 4;
            if (this._pktLen) {
              this._packet = Buffer.allocUnsafe(this._len);
              this._packet.set(new Uint8Array(this._block.buffer, this._block.byteOffset + 4, this._pktLen), 0);
            }
          }
          if (p >= dataLen)
            return;
        }
        if (this._pktLen < this._len) {
          const nb = Math.min(this._len - this._pktLen, dataLen - p);
          let encrypted;
          if (p !== 0 || nb !== dataLen)
            encrypted = new Uint8Array(data.buffer, data.byteOffset + p, nb);
          else
            encrypted = data;
          if (nb === this._len) {
            this._packet = encrypted;
          } else {
            if (!this._packet)
              this._packet = Buffer.allocUnsafe(this._len);
            this._packet.set(encrypted, this._pktLen);
          }
          p += nb;
          this._pktLen += nb;
          if (this._pktLen < this._len || p >= dataLen)
            return;
        }
        {
          const nb = Math.min(this._macActualLen - this._macPos, dataLen - p);
          if (p !== 0 || nb !== dataLen) {
            this._mac.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._macPos);
          } else {
            this._mac.set(data, this._macPos);
          }
          p += nb;
          this._macPos += nb;
          if (this._macPos < this._macActualLen)
            return;
        }
        this._instance.decrypt(this._packet, this.inSeqno, this._block, this._mac);
        const payload = new FastBuffer(this._packet.buffer, this._packet.byteOffset + 1, this._packet.length - this._packet[0] - 1);
        this.inSeqno = this.inSeqno + 1 >>> 0;
        this._blockPos = 0;
        this._len = 0;
        this._packet = null;
        this._pktLen = 0;
        this._macPos = 0;
        this._macInstance = null;
        {
          const ret = this._onPayload(payload);
          if (ret !== undefined)
            return ret === false ? p : ret;
        }
      }
    }
  }
  function ivIncrement(iv) {
    ++iv[11] >>> 8 && ++iv[10] >>> 8 && ++iv[9] >>> 8 && ++iv[8] >>> 8 && ++iv[7] >>> 8 && ++iv[6] >>> 8 && ++iv[5] >>> 8 && ++iv[4] >>> 8;
  }
  var intToBytes = (() => {
    const ret = Buffer.alloc(4);
    return (n) => {
      ret[0] = n >>> 24;
      ret[1] = n >>> 16;
      ret[2] = n >>> 8;
      ret[3] = n;
      return ret;
    };
  })();
  function timingSafeEquals(a, b) {
    if (a.length !== b.length) {
      timingSafeEqual(a, a);
      return false;
    }
    return timingSafeEqual(a, b);
  }
  function createCipher(config) {
    if (typeof config !== "object" || config === null)
      throw new Error("Invalid config");
    if (typeof config.outbound !== "object" || config.outbound === null)
      throw new Error("Invalid outbound");
    const outbound = config.outbound;
    if (typeof outbound.onWrite !== "function")
      throw new Error("Invalid outbound.onWrite");
    if (typeof outbound.cipherInfo !== "object" || outbound.cipherInfo === null)
      throw new Error("Invalid outbound.cipherInfo");
    if (!Buffer.isBuffer(outbound.cipherKey) || outbound.cipherKey.length !== outbound.cipherInfo.keyLen) {
      throw new Error("Invalid outbound.cipherKey");
    }
    if (outbound.cipherInfo.ivLen && (!Buffer.isBuffer(outbound.cipherIV) || outbound.cipherIV.length !== outbound.cipherInfo.ivLen)) {
      throw new Error("Invalid outbound.cipherIV");
    }
    if (typeof outbound.seqno !== "number" || outbound.seqno < 0 || outbound.seqno > MAX_SEQNO) {
      throw new Error("Invalid outbound.seqno");
    }
    const forceNative = !!outbound.forceNative;
    switch (outbound.cipherInfo.sslName) {
      case "aes-128-gcm":
      case "aes-256-gcm":
        return AESGCMCipher && !forceNative ? new AESGCMCipherBinding(config) : new AESGCMCipherNative(config);
      case "chacha20":
        return ChaChaPolyCipher && !forceNative ? new ChaChaPolyCipherBinding(config) : new ChaChaPolyCipherNative(config);
      default: {
        if (typeof outbound.macInfo !== "object" || outbound.macInfo === null)
          throw new Error("Invalid outbound.macInfo");
        if (!Buffer.isBuffer(outbound.macKey) || outbound.macKey.length !== outbound.macInfo.len) {
          throw new Error("Invalid outbound.macKey");
        }
        return GenericCipher && !forceNative ? new GenericCipherBinding(config) : new GenericCipherNative(config);
      }
    }
  }
  function createDecipher(config) {
    if (typeof config !== "object" || config === null)
      throw new Error("Invalid config");
    if (typeof config.inbound !== "object" || config.inbound === null)
      throw new Error("Invalid inbound");
    const inbound = config.inbound;
    if (typeof inbound.onPayload !== "function")
      throw new Error("Invalid inbound.onPayload");
    if (typeof inbound.decipherInfo !== "object" || inbound.decipherInfo === null) {
      throw new Error("Invalid inbound.decipherInfo");
    }
    if (!Buffer.isBuffer(inbound.decipherKey) || inbound.decipherKey.length !== inbound.decipherInfo.keyLen) {
      throw new Error("Invalid inbound.decipherKey");
    }
    if (inbound.decipherInfo.ivLen && (!Buffer.isBuffer(inbound.decipherIV) || inbound.decipherIV.length !== inbound.decipherInfo.ivLen)) {
      throw new Error("Invalid inbound.decipherIV");
    }
    if (typeof inbound.seqno !== "number" || inbound.seqno < 0 || inbound.seqno > MAX_SEQNO) {
      throw new Error("Invalid inbound.seqno");
    }
    const forceNative = !!inbound.forceNative;
    switch (inbound.decipherInfo.sslName) {
      case "aes-128-gcm":
      case "aes-256-gcm":
        return AESGCMDecipher && !forceNative ? new AESGCMDecipherBinding(config) : new AESGCMDecipherNative(config);
      case "chacha20":
        return ChaChaPolyDecipher && !forceNative ? new ChaChaPolyDecipherBinding(config) : new ChaChaPolyDecipherNative(config);
      default: {
        if (typeof inbound.macInfo !== "object" || inbound.macInfo === null)
          throw new Error("Invalid inbound.macInfo");
        if (!Buffer.isBuffer(inbound.macKey) || inbound.macKey.length !== inbound.macInfo.len) {
          throw new Error("Invalid inbound.macKey");
        }
        return GenericDecipher && !forceNative ? new GenericDecipherBinding(config) : new GenericDecipherNative(config);
      }
    }
  }
  module.exports = {
    CIPHER_INFO,
    MAC_INFO,
    bindingAvailable: !!binding,
    init: (() => {
      return new Promise(async (resolve, reject) => {
        if (!poly1305Supported) {
          try {
            POLY1305_WASM_MODULE = await require_poly1305()();
            POLY1305_RESULT_MALLOC = POLY1305_WASM_MODULE._malloc(16);
            poly1305_auth = POLY1305_WASM_MODULE.cwrap("poly1305_auth", null, ["number", "array", "number", "array", "number", "array"]);
          } catch (ex) {
            return reject(ex);
          }
        }
        resolve();
      });
    })(),
    NullCipher,
    createCipher,
    NullDecipher,
    createDecipher
  };
});

// node_modules/ssh2/lib/protocol/keyParser.js
var require_keyParser = __commonJS(function(exports, module) {
  var {
    createDecipheriv,
    createECDH,
    createHash,
    createHmac,
    createSign,
    createVerify,
    getCiphers,
    sign: sign_,
    verify: verify_
  } = __require("crypto");
  var supportedOpenSSLCiphers = getCiphers();
  var { Ber } = require_lib();
  var bcrypt_pbkdf = require_bcrypt_pbkdf().pbkdf;
  var { CIPHER_INFO } = require_crypto();
  var { eddsaSupported, SUPPORTED_CIPHER } = require_constants();
  var {
    bufferSlice,
    makeBufferParser,
    readString,
    readUInt32BE,
    writeUInt32BE
  } = require_utils();
  var SYM_HASH_ALGO = /* @__PURE__ */ Symbol("Hash Algorithm");
  var SYM_PRIV_PEM = /* @__PURE__ */ Symbol("Private key PEM");
  var SYM_PUB_PEM = /* @__PURE__ */ Symbol("Public key PEM");
  var SYM_PUB_SSH = /* @__PURE__ */ Symbol("Public key SSH");
  var SYM_DECRYPTED = /* @__PURE__ */ Symbol("Decrypted Key");
  var CIPHER_INFO_OPENSSL = /* @__PURE__ */ Object.create(null);
  {
    const keys = Object.keys(CIPHER_INFO);
    for (let i = 0;i < keys.length; ++i) {
      const cipherName = CIPHER_INFO[keys[i]].sslName;
      if (!cipherName || CIPHER_INFO_OPENSSL[cipherName])
        continue;
      CIPHER_INFO_OPENSSL[cipherName] = CIPHER_INFO[keys[i]];
    }
  }
  var binaryKeyParser = makeBufferParser();
  function makePEM(type, data) {
    data = data.base64Slice(0, data.length);
    let formatted = data.replace(/.{64}/g, `$&
`);
    if (data.length & 63)
      formatted += `
`;
    return `-----BEGIN ${type} KEY-----
${formatted}-----END ${type} KEY-----`;
  }
  function combineBuffers(buf1, buf2) {
    const result = Buffer.allocUnsafe(buf1.length + buf2.length);
    result.set(buf1, 0);
    result.set(buf2, buf1.length);
    return result;
  }
  function skipFields(buf, nfields) {
    const bufLen = buf.length;
    let pos = buf._pos || 0;
    for (let i = 0;i < nfields; ++i) {
      const left = bufLen - pos;
      if (pos >= bufLen || left < 4)
        return false;
      const len = readUInt32BE(buf, pos);
      if (left < 4 + len)
        return false;
      pos += 4 + len;
    }
    buf._pos = pos;
    return true;
  }
  function genOpenSSLRSAPub(n, e) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.startSequence();
    asnWriter.writeOID("1.2.840.113549.1.1.1");
    asnWriter.writeNull();
    asnWriter.endSequence();
    asnWriter.startSequence(Ber.BitString);
    asnWriter.writeByte(0);
    asnWriter.startSequence();
    asnWriter.writeBuffer(n, Ber.Integer);
    asnWriter.writeBuffer(e, Ber.Integer);
    asnWriter.endSequence();
    asnWriter.endSequence();
    asnWriter.endSequence();
    return makePEM("PUBLIC", asnWriter.buffer);
  }
  function genOpenSSHRSAPub(n, e) {
    const publicKey = Buffer.allocUnsafe(4 + 7 + 4 + e.length + 4 + n.length);
    writeUInt32BE(publicKey, 7, 0);
    publicKey.utf8Write("ssh-rsa", 4, 7);
    let i = 4 + 7;
    writeUInt32BE(publicKey, e.length, i);
    publicKey.set(e, i += 4);
    writeUInt32BE(publicKey, n.length, i += e.length);
    publicKey.set(n, i + 4);
    return publicKey;
  }
  var genOpenSSLRSAPriv = /* @__PURE__ */ (() => {
    function genRSAASN1Buf(n, e, d, p, q, dmp1, dmq1, iqmp) {
      const asnWriter = new Ber.Writer;
      asnWriter.startSequence();
      asnWriter.writeInt(0, Ber.Integer);
      asnWriter.writeBuffer(n, Ber.Integer);
      asnWriter.writeBuffer(e, Ber.Integer);
      asnWriter.writeBuffer(d, Ber.Integer);
      asnWriter.writeBuffer(p, Ber.Integer);
      asnWriter.writeBuffer(q, Ber.Integer);
      asnWriter.writeBuffer(dmp1, Ber.Integer);
      asnWriter.writeBuffer(dmq1, Ber.Integer);
      asnWriter.writeBuffer(iqmp, Ber.Integer);
      asnWriter.endSequence();
      return asnWriter.buffer;
    }
    function bigIntFromBuffer(buf) {
      return BigInt(`0x${buf.hexSlice(0, buf.length)}`);
    }
    function bigIntToBuffer(bn) {
      let hex = bn.toString(16);
      if ((hex.length & 1) !== 0) {
        hex = `0${hex}`;
      } else {
        const sigbit = hex.charCodeAt(0);
        if (sigbit === 56 || sigbit === 57 || sigbit >= 97 && sigbit <= 102) {
          hex = `00${hex}`;
        }
      }
      return Buffer.from(hex, "hex");
    }
    return function genOpenSSLRSAPriv(n, e, d, iqmp, p, q) {
      const bn_d = bigIntFromBuffer(d);
      const dmp1 = bigIntToBuffer(bn_d % (bigIntFromBuffer(p) - 1n));
      const dmq1 = bigIntToBuffer(bn_d % (bigIntFromBuffer(q) - 1n));
      return makePEM("RSA PRIVATE", genRSAASN1Buf(n, e, d, p, q, dmp1, dmq1, iqmp));
    };
  })();
  function genOpenSSLDSAPub(p, q, g, y) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.startSequence();
    asnWriter.writeOID("1.2.840.10040.4.1");
    asnWriter.startSequence();
    asnWriter.writeBuffer(p, Ber.Integer);
    asnWriter.writeBuffer(q, Ber.Integer);
    asnWriter.writeBuffer(g, Ber.Integer);
    asnWriter.endSequence();
    asnWriter.endSequence();
    asnWriter.startSequence(Ber.BitString);
    asnWriter.writeByte(0);
    asnWriter.writeBuffer(y, Ber.Integer);
    asnWriter.endSequence();
    asnWriter.endSequence();
    return makePEM("PUBLIC", asnWriter.buffer);
  }
  function genOpenSSHDSAPub(p, q, g, y) {
    const publicKey = Buffer.allocUnsafe(4 + 7 + 4 + p.length + 4 + q.length + 4 + g.length + 4 + y.length);
    writeUInt32BE(publicKey, 7, 0);
    publicKey.utf8Write("ssh-dss", 4, 7);
    let i = 4 + 7;
    writeUInt32BE(publicKey, p.length, i);
    publicKey.set(p, i += 4);
    writeUInt32BE(publicKey, q.length, i += p.length);
    publicKey.set(q, i += 4);
    writeUInt32BE(publicKey, g.length, i += q.length);
    publicKey.set(g, i += 4);
    writeUInt32BE(publicKey, y.length, i += g.length);
    publicKey.set(y, i + 4);
    return publicKey;
  }
  function genOpenSSLDSAPriv(p, q, g, y, x) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.writeInt(0, Ber.Integer);
    asnWriter.writeBuffer(p, Ber.Integer);
    asnWriter.writeBuffer(q, Ber.Integer);
    asnWriter.writeBuffer(g, Ber.Integer);
    asnWriter.writeBuffer(y, Ber.Integer);
    asnWriter.writeBuffer(x, Ber.Integer);
    asnWriter.endSequence();
    return makePEM("DSA PRIVATE", asnWriter.buffer);
  }
  function genOpenSSLEdPub(pub) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.startSequence();
    asnWriter.writeOID("1.3.101.112");
    asnWriter.endSequence();
    asnWriter.startSequence(Ber.BitString);
    asnWriter.writeByte(0);
    asnWriter._ensure(pub.length);
    asnWriter._buf.set(pub, asnWriter._offset);
    asnWriter._offset += pub.length;
    asnWriter.endSequence();
    asnWriter.endSequence();
    return makePEM("PUBLIC", asnWriter.buffer);
  }
  function genOpenSSHEdPub(pub) {
    const publicKey = Buffer.allocUnsafe(4 + 11 + 4 + pub.length);
    writeUInt32BE(publicKey, 11, 0);
    publicKey.utf8Write("ssh-ed25519", 4, 11);
    writeUInt32BE(publicKey, pub.length, 15);
    publicKey.set(pub, 19);
    return publicKey;
  }
  function genOpenSSLEdPriv(priv) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.writeInt(0, Ber.Integer);
    asnWriter.startSequence();
    asnWriter.writeOID("1.3.101.112");
    asnWriter.endSequence();
    asnWriter.startSequence(Ber.OctetString);
    asnWriter.writeBuffer(priv, Ber.OctetString);
    asnWriter.endSequence();
    asnWriter.endSequence();
    return makePEM("PRIVATE", asnWriter.buffer);
  }
  function genOpenSSLECDSAPub(oid, Q) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.startSequence();
    asnWriter.writeOID("1.2.840.10045.2.1");
    asnWriter.writeOID(oid);
    asnWriter.endSequence();
    asnWriter.startSequence(Ber.BitString);
    asnWriter.writeByte(0);
    asnWriter._ensure(Q.length);
    asnWriter._buf.set(Q, asnWriter._offset);
    asnWriter._offset += Q.length;
    asnWriter.endSequence();
    asnWriter.endSequence();
    return makePEM("PUBLIC", asnWriter.buffer);
  }
  function genOpenSSHECDSAPub(oid, Q) {
    let curveName;
    switch (oid) {
      case "1.2.840.10045.3.1.7":
        curveName = "nistp256";
        break;
      case "1.3.132.0.34":
        curveName = "nistp384";
        break;
      case "1.3.132.0.35":
        curveName = "nistp521";
        break;
      default:
        return;
    }
    const publicKey = Buffer.allocUnsafe(4 + 19 + 4 + 8 + 4 + Q.length);
    writeUInt32BE(publicKey, 19, 0);
    publicKey.utf8Write(`ecdsa-sha2-${curveName}`, 4, 19);
    writeUInt32BE(publicKey, 8, 23);
    publicKey.utf8Write(curveName, 27, 8);
    writeUInt32BE(publicKey, Q.length, 35);
    publicKey.set(Q, 39);
    return publicKey;
  }
  function genOpenSSLECDSAPriv(oid, pub, priv) {
    const asnWriter = new Ber.Writer;
    asnWriter.startSequence();
    asnWriter.writeInt(1, Ber.Integer);
    asnWriter.writeBuffer(priv, Ber.OctetString);
    asnWriter.startSequence(160);
    asnWriter.writeOID(oid);
    asnWriter.endSequence();
    asnWriter.startSequence(161);
    asnWriter.startSequence(Ber.BitString);
    asnWriter.writeByte(0);
    asnWriter._ensure(pub.length);
    asnWriter._buf.set(pub, asnWriter._offset);
    asnWriter._offset += pub.length;
    asnWriter.endSequence();
    asnWriter.endSequence();
    asnWriter.endSequence();
    return makePEM("EC PRIVATE", asnWriter.buffer);
  }
  function genOpenSSLECDSAPubFromPriv(curveName, priv) {
    const tempECDH = createECDH(curveName);
    tempECDH.setPrivateKey(priv);
    return tempECDH.getPublicKey();
  }
  var BaseKey = {
    sign: (() => {
      if (typeof sign_ === "function") {
        return function sign(data, algo) {
          const pem = this[SYM_PRIV_PEM];
          if (pem === null)
            return new Error("No private key available");
          if (!algo || typeof algo !== "string")
            algo = this[SYM_HASH_ALGO];
          try {
            return sign_(algo, data, pem);
          } catch (ex) {
            return ex;
          }
        };
      }
      return function sign(data, algo) {
        const pem = this[SYM_PRIV_PEM];
        if (pem === null)
          return new Error("No private key available");
        if (!algo || typeof algo !== "string")
          algo = this[SYM_HASH_ALGO];
        const signature = createSign(algo);
        signature.update(data);
        try {
          return signature.sign(pem);
        } catch (ex) {
          return ex;
        }
      };
    })(),
    verify: (() => {
      if (typeof verify_ === "function") {
        return function verify(data, signature, algo) {
          const pem = this[SYM_PUB_PEM];
          if (pem === null)
            return new Error("No public key available");
          if (!algo || typeof algo !== "string")
            algo = this[SYM_HASH_ALGO];
          try {
            return verify_(algo, data, pem, signature);
          } catch (ex) {
            return ex;
          }
        };
      }
      return function verify(data, signature, algo) {
        const pem = this[SYM_PUB_PEM];
        if (pem === null)
          return new Error("No public key available");
        if (!algo || typeof algo !== "string")
          algo = this[SYM_HASH_ALGO];
        const verifier = createVerify(algo);
        verifier.update(data);
        try {
          return verifier.verify(pem, signature);
        } catch (ex) {
          return ex;
        }
      };
    })(),
    isPrivateKey: function isPrivateKey() {
      return this[SYM_PRIV_PEM] !== null;
    },
    getPrivatePEM: function getPrivatePEM() {
      return this[SYM_PRIV_PEM];
    },
    getPublicPEM: function getPublicPEM() {
      return this[SYM_PUB_PEM];
    },
    getPublicSSH: function getPublicSSH() {
      return this[SYM_PUB_SSH];
    },
    equals: function equals(key) {
      const parsed = parseKey(key);
      if (parsed instanceof Error)
        return false;
      return this.type === parsed.type && this[SYM_PRIV_PEM] === parsed[SYM_PRIV_PEM] && this[SYM_PUB_PEM] === parsed[SYM_PUB_PEM] && this[SYM_PUB_SSH].equals(parsed[SYM_PUB_SSH]);
    }
  };
  function OpenSSH_Private(type, comment, privPEM, pubPEM, pubSSH, algo, decrypted) {
    this.type = type;
    this.comment = comment;
    this[SYM_PRIV_PEM] = privPEM;
    this[SYM_PUB_PEM] = pubPEM;
    this[SYM_PUB_SSH] = pubSSH;
    this[SYM_HASH_ALGO] = algo;
    this[SYM_DECRYPTED] = decrypted;
  }
  OpenSSH_Private.prototype = BaseKey;
  {
    let parseOpenSSHPrivKeys = function(data, nkeys, decrypted) {
      const keys = [];
      if (data.length < 8)
        return new Error("Malformed OpenSSH private key");
      const check1 = readUInt32BE(data, 0);
      const check2 = readUInt32BE(data, 4);
      if (check1 !== check2) {
        if (decrypted) {
          return new Error("OpenSSH key integrity check failed -- bad passphrase?");
        }
        return new Error("OpenSSH key integrity check failed");
      }
      data._pos = 8;
      let i;
      let oid;
      for (i = 0;i < nkeys; ++i) {
        let algo;
        let privPEM;
        let pubPEM;
        let pubSSH;
        const type = readString(data, data._pos, true);
        if (type === undefined)
          return new Error("Malformed OpenSSH private key");
        switch (type) {
          case "ssh-rsa": {
            const n = readString(data, data._pos);
            if (n === undefined)
              return new Error("Malformed OpenSSH private key");
            const e = readString(data, data._pos);
            if (e === undefined)
              return new Error("Malformed OpenSSH private key");
            const d = readString(data, data._pos);
            if (d === undefined)
              return new Error("Malformed OpenSSH private key");
            const iqmp = readString(data, data._pos);
            if (iqmp === undefined)
              return new Error("Malformed OpenSSH private key");
            const p = readString(data, data._pos);
            if (p === undefined)
              return new Error("Malformed OpenSSH private key");
            const q = readString(data, data._pos);
            if (q === undefined)
              return new Error("Malformed OpenSSH private key");
            pubPEM = genOpenSSLRSAPub(n, e);
            pubSSH = genOpenSSHRSAPub(n, e);
            privPEM = genOpenSSLRSAPriv(n, e, d, iqmp, p, q);
            algo = "sha1";
            break;
          }
          case "ssh-dss": {
            const p = readString(data, data._pos);
            if (p === undefined)
              return new Error("Malformed OpenSSH private key");
            const q = readString(data, data._pos);
            if (q === undefined)
              return new Error("Malformed OpenSSH private key");
            const g = readString(data, data._pos);
            if (g === undefined)
              return new Error("Malformed OpenSSH private key");
            const y = readString(data, data._pos);
            if (y === undefined)
              return new Error("Malformed OpenSSH private key");
            const x = readString(data, data._pos);
            if (x === undefined)
              return new Error("Malformed OpenSSH private key");
            pubPEM = genOpenSSLDSAPub(p, q, g, y);
            pubSSH = genOpenSSHDSAPub(p, q, g, y);
            privPEM = genOpenSSLDSAPriv(p, q, g, y, x);
            algo = "sha1";
            break;
          }
          case "ssh-ed25519": {
            if (!eddsaSupported)
              return new Error(`Unsupported OpenSSH private key type: ${type}`);
            const edpub = readString(data, data._pos);
            if (edpub === undefined || edpub.length !== 32)
              return new Error("Malformed OpenSSH private key");
            const edpriv = readString(data, data._pos);
            if (edpriv === undefined || edpriv.length !== 64)
              return new Error("Malformed OpenSSH private key");
            pubPEM = genOpenSSLEdPub(edpub);
            pubSSH = genOpenSSHEdPub(edpub);
            privPEM = genOpenSSLEdPriv(bufferSlice(edpriv, 0, 32));
            algo = null;
            break;
          }
          case "ecdsa-sha2-nistp256":
            algo = "sha256";
            oid = "1.2.840.10045.3.1.7";
          case "ecdsa-sha2-nistp384":
            if (algo === undefined) {
              algo = "sha384";
              oid = "1.3.132.0.34";
            }
          case "ecdsa-sha2-nistp521": {
            if (algo === undefined) {
              algo = "sha512";
              oid = "1.3.132.0.35";
            }
            if (!skipFields(data, 1))
              return new Error("Malformed OpenSSH private key");
            const ecpub = readString(data, data._pos);
            if (ecpub === undefined)
              return new Error("Malformed OpenSSH private key");
            const ecpriv = readString(data, data._pos);
            if (ecpriv === undefined)
              return new Error("Malformed OpenSSH private key");
            pubPEM = genOpenSSLECDSAPub(oid, ecpub);
            pubSSH = genOpenSSHECDSAPub(oid, ecpub);
            privPEM = genOpenSSLECDSAPriv(oid, ecpub, ecpriv);
            break;
          }
          default:
            return new Error(`Unsupported OpenSSH private key type: ${type}`);
        }
        const privComment = readString(data, data._pos, true);
        if (privComment === undefined)
          return new Error("Malformed OpenSSH private key");
        keys.push(new OpenSSH_Private(type, privComment, privPEM, pubPEM, pubSSH, algo, decrypted));
      }
      let cnt = 0;
      for (i = data._pos;i < data.length; ++i) {
        if (data[i] !== ++cnt % 255)
          return new Error("Malformed OpenSSH private key");
      }
      return keys;
    };
    const regexp = /^-----BEGIN OPENSSH PRIVATE KEY-----(?:\r\n|\n)([\s\S]+)(?:\r\n|\n)-----END OPENSSH PRIVATE KEY-----$/;
    OpenSSH_Private.parse = (str, passphrase) => {
      const m = regexp.exec(str);
      if (m === null)
        return null;
      let ret;
      const data = Buffer.from(m[1], "base64");
      if (data.length < 31)
        return new Error("Malformed OpenSSH private key");
      const magic = data.utf8Slice(0, 15);
      if (magic !== "openssh-key-v1\x00")
        return new Error(`Unsupported OpenSSH key magic: ${magic}`);
      const cipherName = readString(data, 15, true);
      if (cipherName === undefined)
        return new Error("Malformed OpenSSH private key");
      if (cipherName !== "none" && SUPPORTED_CIPHER.indexOf(cipherName) === -1)
        return new Error(`Unsupported cipher for OpenSSH key: ${cipherName}`);
      const kdfName = readString(data, data._pos, true);
      if (kdfName === undefined)
        return new Error("Malformed OpenSSH private key");
      if (kdfName !== "none") {
        if (cipherName === "none")
          return new Error("Malformed OpenSSH private key");
        if (kdfName !== "bcrypt")
          return new Error(`Unsupported kdf name for OpenSSH key: ${kdfName}`);
        if (!passphrase) {
          return new Error("Encrypted private OpenSSH key detected, but no passphrase given");
        }
      } else if (cipherName !== "none") {
        return new Error("Malformed OpenSSH private key");
      }
      let encInfo;
      let cipherKey;
      let cipherIV;
      if (cipherName !== "none")
        encInfo = CIPHER_INFO[cipherName];
      const kdfOptions = readString(data, data._pos);
      if (kdfOptions === undefined)
        return new Error("Malformed OpenSSH private key");
      if (kdfOptions.length) {
        switch (kdfName) {
          case "none":
            return new Error("Malformed OpenSSH private key");
          case "bcrypt": {
            const salt = readString(kdfOptions, 0);
            if (salt === undefined || kdfOptions._pos + 4 > kdfOptions.length)
              return new Error("Malformed OpenSSH private key");
            const rounds = readUInt32BE(kdfOptions, kdfOptions._pos);
            const gen = Buffer.allocUnsafe(encInfo.keyLen + encInfo.ivLen);
            const r = bcrypt_pbkdf(passphrase, passphrase.length, salt, salt.length, gen, gen.length, rounds);
            if (r !== 0)
              return new Error("Failed to generate information to decrypt key");
            cipherKey = bufferSlice(gen, 0, encInfo.keyLen);
            cipherIV = bufferSlice(gen, encInfo.keyLen, gen.length);
            break;
          }
        }
      } else if (kdfName !== "none") {
        return new Error("Malformed OpenSSH private key");
      }
      if (data._pos + 3 >= data.length)
        return new Error("Malformed OpenSSH private key");
      const keyCount = readUInt32BE(data, data._pos);
      data._pos += 4;
      if (keyCount > 0) {
        for (let i = 0;i < keyCount; ++i) {
          const pubData = readString(data, data._pos);
          if (pubData === undefined)
            return new Error("Malformed OpenSSH private key");
          const type = readString(pubData, 0, true);
          if (type === undefined)
            return new Error("Malformed OpenSSH private key");
        }
        let privBlob = readString(data, data._pos);
        if (privBlob === undefined)
          return new Error("Malformed OpenSSH private key");
        if (cipherKey !== undefined) {
          if (privBlob.length < encInfo.blockLen || privBlob.length % encInfo.blockLen !== 0) {
            return new Error("Malformed OpenSSH private key");
          }
          try {
            const options = { authTagLength: encInfo.authLen };
            const decipher = createDecipheriv(encInfo.sslName, cipherKey, cipherIV, options);
            decipher.setAutoPadding(false);
            if (encInfo.authLen > 0) {
              if (data.length - data._pos < encInfo.authLen)
                return new Error("Malformed OpenSSH private key");
              decipher.setAuthTag(bufferSlice(data, data._pos, data._pos += encInfo.authLen));
            }
            privBlob = combineBuffers(decipher.update(privBlob), decipher.final());
          } catch (ex) {
            return ex;
          }
        }
        if (data._pos !== data.length)
          return new Error("Malformed OpenSSH private key");
        ret = parseOpenSSHPrivKeys(privBlob, keyCount, cipherKey !== undefined);
      } else {
        ret = [];
      }
      if (ret instanceof Error)
        return ret;
      return ret[0];
    };
  }
  function OpenSSH_Old_Private(type, comment, privPEM, pubPEM, pubSSH, algo, decrypted) {
    this.type = type;
    this.comment = comment;
    this[SYM_PRIV_PEM] = privPEM;
    this[SYM_PUB_PEM] = pubPEM;
    this[SYM_PUB_SSH] = pubSSH;
    this[SYM_HASH_ALGO] = algo;
    this[SYM_DECRYPTED] = decrypted;
  }
  OpenSSH_Old_Private.prototype = BaseKey;
  {
    const regexp = /^-----BEGIN (RSA|DSA|EC) PRIVATE KEY-----(?:\r\n|\n)((?:[^:]+:\s*[\S].*(?:\r\n|\n))*)([\s\S]+)(?:\r\n|\n)-----END (RSA|DSA|EC) PRIVATE KEY-----$/;
    OpenSSH_Old_Private.parse = (str, passphrase) => {
      const m = regexp.exec(str);
      if (m === null)
        return null;
      let privBlob = Buffer.from(m[3], "base64");
      let headers = m[2];
      let decrypted = false;
      if (headers !== undefined) {
        headers = headers.split(/\r\n|\n/g);
        for (let i = 0;i < headers.length; ++i) {
          const header = headers[i];
          let sepIdx = header.indexOf(":");
          if (header.slice(0, sepIdx) === "DEK-Info") {
            const val = header.slice(sepIdx + 2);
            sepIdx = val.indexOf(",");
            if (sepIdx === -1)
              continue;
            const cipherName = val.slice(0, sepIdx).toLowerCase();
            if (supportedOpenSSLCiphers.indexOf(cipherName) === -1) {
              return new Error(`Cipher (${cipherName}) not supported ` + "for encrypted OpenSSH private key");
            }
            const encInfo = CIPHER_INFO_OPENSSL[cipherName];
            if (!encInfo) {
              return new Error(`Cipher (${cipherName}) not supported ` + "for encrypted OpenSSH private key");
            }
            const cipherIV = Buffer.from(val.slice(sepIdx + 1), "hex");
            if (cipherIV.length !== encInfo.ivLen)
              return new Error("Malformed encrypted OpenSSH private key");
            if (!passphrase) {
              return new Error("Encrypted OpenSSH private key detected, but no passphrase given");
            }
            const ivSlice = bufferSlice(cipherIV, 0, 8);
            let cipherKey = createHash("md5").update(passphrase).update(ivSlice).digest();
            while (cipherKey.length < encInfo.keyLen) {
              cipherKey = combineBuffers(cipherKey, createHash("md5").update(cipherKey).update(passphrase).update(ivSlice).digest());
            }
            if (cipherKey.length > encInfo.keyLen)
              cipherKey = bufferSlice(cipherKey, 0, encInfo.keyLen);
            try {
              const decipher = createDecipheriv(cipherName, cipherKey, cipherIV);
              decipher.setAutoPadding(false);
              privBlob = combineBuffers(decipher.update(privBlob), decipher.final());
              decrypted = true;
            } catch (ex) {
              return ex;
            }
          }
        }
      }
      let type;
      let privPEM;
      let pubPEM;
      let pubSSH;
      let algo;
      let reader;
      let errMsg = "Malformed OpenSSH private key";
      if (decrypted)
        errMsg += ". Bad passphrase?";
      switch (m[1]) {
        case "RSA":
          type = "ssh-rsa";
          privPEM = makePEM("RSA PRIVATE", privBlob);
          try {
            reader = new Ber.Reader(privBlob);
            reader.readSequence();
            reader.readInt();
            const n = reader.readString(Ber.Integer, true);
            if (n === null)
              return new Error(errMsg);
            const e = reader.readString(Ber.Integer, true);
            if (e === null)
              return new Error(errMsg);
            pubPEM = genOpenSSLRSAPub(n, e);
            pubSSH = genOpenSSHRSAPub(n, e);
          } catch {
            return new Error(errMsg);
          }
          algo = "sha1";
          break;
        case "DSA":
          type = "ssh-dss";
          privPEM = makePEM("DSA PRIVATE", privBlob);
          try {
            reader = new Ber.Reader(privBlob);
            reader.readSequence();
            reader.readInt();
            const p = reader.readString(Ber.Integer, true);
            if (p === null)
              return new Error(errMsg);
            const q = reader.readString(Ber.Integer, true);
            if (q === null)
              return new Error(errMsg);
            const g = reader.readString(Ber.Integer, true);
            if (g === null)
              return new Error(errMsg);
            const y = reader.readString(Ber.Integer, true);
            if (y === null)
              return new Error(errMsg);
            pubPEM = genOpenSSLDSAPub(p, q, g, y);
            pubSSH = genOpenSSHDSAPub(p, q, g, y);
          } catch {
            return new Error(errMsg);
          }
          algo = "sha1";
          break;
        case "EC": {
          let ecSSLName;
          let ecPriv;
          let ecOID;
          try {
            reader = new Ber.Reader(privBlob);
            reader.readSequence();
            reader.readInt();
            ecPriv = reader.readString(Ber.OctetString, true);
            reader.readByte();
            const offset = reader.readLength();
            if (offset !== null) {
              reader._offset = offset;
              ecOID = reader.readOID();
              if (ecOID === null)
                return new Error(errMsg);
              switch (ecOID) {
                case "1.2.840.10045.3.1.7":
                  ecSSLName = "prime256v1";
                  type = "ecdsa-sha2-nistp256";
                  algo = "sha256";
                  break;
                case "1.3.132.0.34":
                  ecSSLName = "secp384r1";
                  type = "ecdsa-sha2-nistp384";
                  algo = "sha384";
                  break;
                case "1.3.132.0.35":
                  ecSSLName = "secp521r1";
                  type = "ecdsa-sha2-nistp521";
                  algo = "sha512";
                  break;
                default:
                  return new Error(`Unsupported private key EC OID: ${ecOID}`);
              }
            } else {
              return new Error(errMsg);
            }
          } catch {
            return new Error(errMsg);
          }
          privPEM = makePEM("EC PRIVATE", privBlob);
          const pubBlob = genOpenSSLECDSAPubFromPriv(ecSSLName, ecPriv);
          pubPEM = genOpenSSLECDSAPub(ecOID, pubBlob);
          pubSSH = genOpenSSHECDSAPub(ecOID, pubBlob);
          break;
        }
      }
      return new OpenSSH_Old_Private(type, "", privPEM, pubPEM, pubSSH, algo, decrypted);
    };
  }
  function PPK_Private(type, comment, privPEM, pubPEM, pubSSH, algo, decrypted) {
    this.type = type;
    this.comment = comment;
    this[SYM_PRIV_PEM] = privPEM;
    this[SYM_PUB_PEM] = pubPEM;
    this[SYM_PUB_SSH] = pubSSH;
    this[SYM_HASH_ALGO] = algo;
    this[SYM_DECRYPTED] = decrypted;
  }
  PPK_Private.prototype = BaseKey;
  {
    const EMPTY_PASSPHRASE = Buffer.alloc(0);
    const PPK_IV = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const PPK_PP1 = Buffer.from([0, 0, 0, 0]);
    const PPK_PP2 = Buffer.from([0, 0, 0, 1]);
    const regexp = /^PuTTY-User-Key-File-2: (ssh-(?:rsa|dss))\r?\nEncryption: (aes256-cbc|none)\r?\nComment: ([^\r\n]*)\r?\nPublic-Lines: \d+\r?\n([\s\S]+?)\r?\nPrivate-Lines: \d+\r?\n([\s\S]+?)\r?\nPrivate-MAC: ([^\r\n]+)/;
    PPK_Private.parse = (str, passphrase) => {
      const m = regexp.exec(str);
      if (m === null)
        return null;
      const cipherName = m[2];
      const encrypted = cipherName !== "none";
      if (encrypted && !passphrase) {
        return new Error("Encrypted PPK private key detected, but no passphrase given");
      }
      let privBlob = Buffer.from(m[5], "base64");
      if (encrypted) {
        const encInfo = CIPHER_INFO[cipherName];
        let cipherKey = combineBuffers(createHash("sha1").update(PPK_PP1).update(passphrase).digest(), createHash("sha1").update(PPK_PP2).update(passphrase).digest());
        if (cipherKey.length > encInfo.keyLen)
          cipherKey = bufferSlice(cipherKey, 0, encInfo.keyLen);
        try {
          const decipher = createDecipheriv(encInfo.sslName, cipherKey, PPK_IV);
          decipher.setAutoPadding(false);
          privBlob = combineBuffers(decipher.update(privBlob), decipher.final());
        } catch (ex) {
          return ex;
        }
      }
      const type = m[1];
      const comment = m[3];
      const pubBlob = Buffer.from(m[4], "base64");
      const mac = m[6];
      const typeLen = type.length;
      const cipherNameLen = cipherName.length;
      const commentLen = Buffer.byteLength(comment);
      const pubLen = pubBlob.length;
      const privLen = privBlob.length;
      const macData = Buffer.allocUnsafe(4 + typeLen + 4 + cipherNameLen + 4 + commentLen + 4 + pubLen + 4 + privLen);
      let p = 0;
      writeUInt32BE(macData, typeLen, p);
      macData.utf8Write(type, p += 4, typeLen);
      writeUInt32BE(macData, cipherNameLen, p += typeLen);
      macData.utf8Write(cipherName, p += 4, cipherNameLen);
      writeUInt32BE(macData, commentLen, p += cipherNameLen);
      macData.utf8Write(comment, p += 4, commentLen);
      writeUInt32BE(macData, pubLen, p += commentLen);
      macData.set(pubBlob, p += 4);
      writeUInt32BE(macData, privLen, p += pubLen);
      macData.set(privBlob, p + 4);
      if (!passphrase)
        passphrase = EMPTY_PASSPHRASE;
      const calcMAC = createHmac("sha1", createHash("sha1").update("putty-private-key-file-mac-key").update(passphrase).digest()).update(macData).digest("hex");
      if (calcMAC !== mac) {
        if (encrypted) {
          return new Error("PPK private key integrity check failed -- bad passphrase?");
        }
        return new Error("PPK private key integrity check failed");
      }
      let pubPEM;
      let pubSSH;
      let privPEM;
      pubBlob._pos = 0;
      skipFields(pubBlob, 1);
      switch (type) {
        case "ssh-rsa": {
          const e = readString(pubBlob, pubBlob._pos);
          if (e === undefined)
            return new Error("Malformed PPK public key");
          const n = readString(pubBlob, pubBlob._pos);
          if (n === undefined)
            return new Error("Malformed PPK public key");
          const d = readString(privBlob, 0);
          if (d === undefined)
            return new Error("Malformed PPK private key");
          const p = readString(privBlob, privBlob._pos);
          if (p === undefined)
            return new Error("Malformed PPK private key");
          const q = readString(privBlob, privBlob._pos);
          if (q === undefined)
            return new Error("Malformed PPK private key");
          const iqmp = readString(privBlob, privBlob._pos);
          if (iqmp === undefined)
            return new Error("Malformed PPK private key");
          pubPEM = genOpenSSLRSAPub(n, e);
          pubSSH = genOpenSSHRSAPub(n, e);
          privPEM = genOpenSSLRSAPriv(n, e, d, iqmp, p, q);
          break;
        }
        case "ssh-dss": {
          const p = readString(pubBlob, pubBlob._pos);
          if (p === undefined)
            return new Error("Malformed PPK public key");
          const q = readString(pubBlob, pubBlob._pos);
          if (q === undefined)
            return new Error("Malformed PPK public key");
          const g = readString(pubBlob, pubBlob._pos);
          if (g === undefined)
            return new Error("Malformed PPK public key");
          const y = readString(pubBlob, pubBlob._pos);
          if (y === undefined)
            return new Error("Malformed PPK public key");
          const x = readString(privBlob, 0);
          if (x === undefined)
            return new Error("Malformed PPK private key");
          pubPEM = genOpenSSLDSAPub(p, q, g, y);
          pubSSH = genOpenSSHDSAPub(p, q, g, y);
          privPEM = genOpenSSLDSAPriv(p, q, g, y, x);
          break;
        }
      }
      return new PPK_Private(type, comment, privPEM, pubPEM, pubSSH, "sha1", encrypted);
    };
  }
  function OpenSSH_Public(type, comment, pubPEM, pubSSH, algo) {
    this.type = type;
    this.comment = comment;
    this[SYM_PRIV_PEM] = null;
    this[SYM_PUB_PEM] = pubPEM;
    this[SYM_PUB_SSH] = pubSSH;
    this[SYM_HASH_ALGO] = algo;
    this[SYM_DECRYPTED] = false;
  }
  OpenSSH_Public.prototype = BaseKey;
  {
    let regexp;
    if (eddsaSupported)
      regexp = /^(((?:ssh-(?:rsa|dss|ed25519))|ecdsa-sha2-nistp(?:256|384|521))(?:-cert-v0[01]@openssh.com)?) ([A-Z0-9a-z/+=]+)(?:$|\s+([\S].*)?)$/;
    else
      regexp = /^(((?:ssh-(?:rsa|dss))|ecdsa-sha2-nistp(?:256|384|521))(?:-cert-v0[01]@openssh.com)?) ([A-Z0-9a-z/+=]+)(?:$|\s+([\S].*)?)$/;
    OpenSSH_Public.parse = (str) => {
      const m = regexp.exec(str);
      if (m === null)
        return null;
      const fullType = m[1];
      const baseType = m[2];
      const data = Buffer.from(m[3], "base64");
      const comment = m[4] || "";
      const type = readString(data, data._pos, true);
      if (type === undefined || type.indexOf(baseType) !== 0)
        return new Error("Malformed OpenSSH public key");
      return parseDER(data, baseType, comment, fullType);
    };
  }
  function RFC4716_Public(type, comment, pubPEM, pubSSH, algo) {
    this.type = type;
    this.comment = comment;
    this[SYM_PRIV_PEM] = null;
    this[SYM_PUB_PEM] = pubPEM;
    this[SYM_PUB_SSH] = pubSSH;
    this[SYM_HASH_ALGO] = algo;
    this[SYM_DECRYPTED] = false;
  }
  RFC4716_Public.prototype = BaseKey;
  {
    const regexp = /^---- BEGIN SSH2 PUBLIC KEY ----(?:\r?\n)((?:.{0,72}\r?\n)+)---- END SSH2 PUBLIC KEY ----$/;
    const RE_DATA = /^[A-Z0-9a-z/+=\r\n]+$/;
    const RE_HEADER = /^([\x21-\x39\x3B-\x7E]{1,64}): ((?:[^\\]*\\\r?\n)*[^\r\n]+)\r?\n/gm;
    const RE_HEADER_ENDS = /\\\r?\n/g;
    RFC4716_Public.parse = (str) => {
      let m = regexp.exec(str);
      if (m === null)
        return null;
      const body = m[1];
      let dataStart = 0;
      let comment = "";
      while (m = RE_HEADER.exec(body)) {
        const headerName = m[1];
        const headerValue = m[2].replace(RE_HEADER_ENDS, "");
        if (headerValue.length > 1024) {
          RE_HEADER.lastIndex = 0;
          return new Error("Malformed RFC4716 public key");
        }
        dataStart = RE_HEADER.lastIndex;
        if (headerName.toLowerCase() === "comment") {
          comment = headerValue;
          if (comment.length > 1 && comment.charCodeAt(0) === 34 && comment.charCodeAt(comment.length - 1) === 34) {
            comment = comment.slice(1, -1);
          }
        }
      }
      let data = body.slice(dataStart);
      if (!RE_DATA.test(data))
        return new Error("Malformed RFC4716 public key");
      data = Buffer.from(data, "base64");
      const type = readString(data, 0, true);
      if (type === undefined)
        return new Error("Malformed RFC4716 public key");
      let pubPEM = null;
      let pubSSH = null;
      switch (type) {
        case "ssh-rsa": {
          const e = readString(data, data._pos);
          if (e === undefined)
            return new Error("Malformed RFC4716 public key");
          const n = readString(data, data._pos);
          if (n === undefined)
            return new Error("Malformed RFC4716 public key");
          pubPEM = genOpenSSLRSAPub(n, e);
          pubSSH = genOpenSSHRSAPub(n, e);
          break;
        }
        case "ssh-dss": {
          const p = readString(data, data._pos);
          if (p === undefined)
            return new Error("Malformed RFC4716 public key");
          const q = readString(data, data._pos);
          if (q === undefined)
            return new Error("Malformed RFC4716 public key");
          const g = readString(data, data._pos);
          if (g === undefined)
            return new Error("Malformed RFC4716 public key");
          const y = readString(data, data._pos);
          if (y === undefined)
            return new Error("Malformed RFC4716 public key");
          pubPEM = genOpenSSLDSAPub(p, q, g, y);
          pubSSH = genOpenSSHDSAPub(p, q, g, y);
          break;
        }
        default:
          return new Error("Malformed RFC4716 public key");
      }
      return new RFC4716_Public(type, comment, pubPEM, pubSSH, "sha1");
    };
  }
  function parseDER(data, baseType, comment, fullType) {
    if (!isSupportedKeyType(baseType))
      return new Error(`Unsupported OpenSSH public key type: ${baseType}`);
    let algo;
    let oid;
    let pubPEM = null;
    let pubSSH = null;
    switch (baseType) {
      case "ssh-rsa": {
        const e = readString(data, data._pos || 0);
        if (e === undefined)
          return new Error("Malformed OpenSSH public key");
        const n = readString(data, data._pos);
        if (n === undefined)
          return new Error("Malformed OpenSSH public key");
        pubPEM = genOpenSSLRSAPub(n, e);
        pubSSH = genOpenSSHRSAPub(n, e);
        algo = "sha1";
        break;
      }
      case "ssh-dss": {
        const p = readString(data, data._pos || 0);
        if (p === undefined)
          return new Error("Malformed OpenSSH public key");
        const q = readString(data, data._pos);
        if (q === undefined)
          return new Error("Malformed OpenSSH public key");
        const g = readString(data, data._pos);
        if (g === undefined)
          return new Error("Malformed OpenSSH public key");
        const y = readString(data, data._pos);
        if (y === undefined)
          return new Error("Malformed OpenSSH public key");
        pubPEM = genOpenSSLDSAPub(p, q, g, y);
        pubSSH = genOpenSSHDSAPub(p, q, g, y);
        algo = "sha1";
        break;
      }
      case "ssh-ed25519": {
        const edpub = readString(data, data._pos || 0);
        if (edpub === undefined || edpub.length !== 32)
          return new Error("Malformed OpenSSH public key");
        pubPEM = genOpenSSLEdPub(edpub);
        pubSSH = genOpenSSHEdPub(edpub);
        algo = null;
        break;
      }
      case "ecdsa-sha2-nistp256":
        algo = "sha256";
        oid = "1.2.840.10045.3.1.7";
      case "ecdsa-sha2-nistp384":
        if (algo === undefined) {
          algo = "sha384";
          oid = "1.3.132.0.34";
        }
      case "ecdsa-sha2-nistp521": {
        if (algo === undefined) {
          algo = "sha512";
          oid = "1.3.132.0.35";
        }
        if (!skipFields(data, 1))
          return new Error("Malformed OpenSSH public key");
        const ecpub = readString(data, data._pos || 0);
        if (ecpub === undefined)
          return new Error("Malformed OpenSSH public key");
        pubPEM = genOpenSSLECDSAPub(oid, ecpub);
        pubSSH = genOpenSSHECDSAPub(oid, ecpub);
        break;
      }
      default:
        return new Error(`Unsupported OpenSSH public key type: ${baseType}`);
    }
    return new OpenSSH_Public(fullType, comment, pubPEM, pubSSH, algo);
  }
  function isSupportedKeyType(type) {
    switch (type) {
      case "ssh-rsa":
      case "ssh-dss":
      case "ecdsa-sha2-nistp256":
      case "ecdsa-sha2-nistp384":
      case "ecdsa-sha2-nistp521":
        return true;
      case "ssh-ed25519":
        if (eddsaSupported)
          return true;
      default:
        return false;
    }
  }
  function isParsedKey(val) {
    if (!val)
      return false;
    return typeof val[SYM_DECRYPTED] === "boolean";
  }
  function parseKey(data, passphrase) {
    if (isParsedKey(data))
      return data;
    let origBuffer;
    if (Buffer.isBuffer(data)) {
      origBuffer = data;
      data = data.utf8Slice(0, data.length).trim();
    } else if (typeof data === "string") {
      data = data.trim();
    } else {
      return new Error("Key data must be a Buffer or string");
    }
    if (passphrase != null) {
      if (typeof passphrase === "string")
        passphrase = Buffer.from(passphrase);
      else if (!Buffer.isBuffer(passphrase))
        return new Error("Passphrase must be a string or Buffer when supplied");
    }
    let ret;
    if ((ret = OpenSSH_Private.parse(data, passphrase)) !== null)
      return ret;
    if ((ret = OpenSSH_Old_Private.parse(data, passphrase)) !== null)
      return ret;
    if ((ret = PPK_Private.parse(data, passphrase)) !== null)
      return ret;
    if ((ret = OpenSSH_Public.parse(data)) !== null)
      return ret;
    if ((ret = RFC4716_Public.parse(data)) !== null)
      return ret;
    if (origBuffer) {
      binaryKeyParser.init(origBuffer, 0);
      const type = binaryKeyParser.readString(true);
      if (type !== undefined) {
        data = binaryKeyParser.readRaw();
        if (data !== undefined) {
          ret = parseDER(data, type, "", type);
          if (ret instanceof Error)
            ret = null;
        }
      }
      binaryKeyParser.clear();
    }
    if (ret)
      return ret;
    return new Error("Unsupported key format");
  }
  module.exports = {
    isParsedKey,
    isSupportedKeyType,
    parseDERKey: (data, type) => parseDER(data, type, "", type),
    parseKey
  };
});

// node_modules/ssh2/lib/agent.js
var require_agent = __commonJS(function(exports, module) {
  var { Socket } = __require("net");
  var { Duplex } = __require("stream");
  var { readFile } = __require("fs");
  var { execFile } = __require("child_process");
  var { isParsedKey, parseKey } = require_keyParser();
  var {
    makeBufferParser,
    readUInt32BE,
    writeUInt32BE,
    writeUInt32LE
  } = require_utils();
  function once(cb) {
    let called = false;
    return (...args) => {
      if (called)
        return;
      called = true;
      cb(...args);
    };
  }
  function concat(buf1, buf2) {
    const combined = Buffer.allocUnsafe(buf1.length + buf2.length);
    buf1.copy(combined, 0);
    buf2.copy(combined, buf1.length);
    return combined;
  }
  function noop() {}
  var EMPTY_BUF = Buffer.alloc(0);
  var binaryParser = makeBufferParser();

  class BaseAgent {
    getIdentities(cb) {
      cb(new Error("Missing getIdentities() implementation"));
    }
    sign(pubKey, data, options, cb) {
      if (typeof options === "function")
        cb = options;
      cb(new Error("Missing sign() implementation"));
    }
  }

  class OpenSSHAgent extends BaseAgent {
    constructor(socketPath) {
      super();
      this.socketPath = socketPath;
    }
    getStream(cb) {
      cb = once(cb);
      const sock = new Socket;
      sock.on("connect", () => {
        cb(null, sock);
      });
      sock.on("close", onFail).on("end", onFail).on("error", onFail);
      sock.connect(this.socketPath);
      function onFail() {
        try {
          sock.destroy();
        } catch {}
        cb(new Error("Failed to connect to agent"));
      }
    }
    getIdentities(cb) {
      cb = once(cb);
      this.getStream((err, stream) => {
        function onFail(err) {
          if (stream) {
            try {
              stream.destroy();
            } catch {}
          }
          if (!err)
            err = new Error("Failed to retrieve identities from agent");
          cb(err);
        }
        if (err)
          return onFail(err);
        const protocol = new AgentProtocol(true);
        protocol.on("error", onFail);
        protocol.pipe(stream).pipe(protocol);
        stream.on("close", onFail).on("end", onFail).on("error", onFail);
        protocol.getIdentities((err, keys) => {
          if (err)
            return onFail(err);
          try {
            stream.destroy();
          } catch {}
          cb(null, keys);
        });
      });
    }
    sign(pubKey, data, options, cb) {
      if (typeof options === "function") {
        cb = options;
        options = undefined;
      } else if (typeof options !== "object" || options === null) {
        options = undefined;
      }
      cb = once(cb);
      this.getStream((err, stream) => {
        function onFail(err) {
          if (stream) {
            try {
              stream.destroy();
            } catch {}
          }
          if (!err)
            err = new Error("Failed to sign data with agent");
          cb(err);
        }
        if (err)
          return onFail(err);
        const protocol = new AgentProtocol(true);
        protocol.on("error", onFail);
        protocol.pipe(stream).pipe(protocol);
        stream.on("close", onFail).on("end", onFail).on("error", onFail);
        protocol.sign(pubKey, data, options, (err, sig) => {
          if (err)
            return onFail(err);
          try {
            stream.destroy();
          } catch {}
          cb(null, sig);
        });
      });
    }
  }
  var CygwinAgent = /* @__PURE__ */ (() => {
    const RE_CYGWIN_SOCK = /^!<socket >(\d+) s ([A-Z0-9]{8}-[A-Z0-9]{8}-[A-Z0-9]{8}-[A-Z0-9]{8})/;
    return class CygwinAgent extends OpenSSHAgent {
      getStream(cb) {
        cb = once(cb);
        let socketPath = this.socketPath;
        let triedCygpath = false;
        readFile(socketPath, function readCygsocket(err, data) {
          if (err) {
            if (triedCygpath)
              return cb(new Error("Invalid cygwin unix socket path"));
            execFile("cygpath", ["-w", socketPath], (err, stdout, stderr) => {
              if (err || stdout.length === 0)
                return cb(new Error("Invalid cygwin unix socket path"));
              triedCygpath = true;
              socketPath = stdout.toString().replace(/[\r\n]/g, "");
              readFile(socketPath, readCygsocket);
            });
            return;
          }
          const m = RE_CYGWIN_SOCK.exec(data.toString("ascii"));
          if (!m)
            return cb(new Error("Malformed cygwin unix socket file"));
          let state;
          let bc = 0;
          let isRetrying = false;
          const inBuf = [];
          let sock;
          let credsBuf = Buffer.alloc(12);
          const port = parseInt(m[1], 10);
          const secret = m[2].replace(/-/g, "");
          const secretBuf = Buffer.allocUnsafe(16);
          for (let i = 0, j = 0;j < 32; ++i, j += 2)
            secretBuf[i] = parseInt(secret.substring(j, j + 2), 16);
          for (let i = 0;i < 16; i += 4)
            writeUInt32LE(secretBuf, readUInt32BE(secretBuf, i), i);
          tryConnect();
          function _onconnect() {
            bc = 0;
            state = "secret";
            sock.write(secretBuf);
          }
          function _ondata(data) {
            bc += data.length;
            if (state === "secret") {
              if (bc === 16) {
                bc = 0;
                state = "creds";
                sock.write(credsBuf);
              }
              return;
            }
            if (state === "creds") {
              if (!isRetrying)
                inBuf.push(data);
              if (bc === 12) {
                sock.removeListener("connect", _onconnect);
                sock.removeListener("data", _ondata);
                sock.removeListener("error", onFail);
                sock.removeListener("end", onFail);
                sock.removeListener("close", onFail);
                if (isRetrying)
                  return cb(null, sock);
                isRetrying = true;
                credsBuf = Buffer.concat(inBuf);
                writeUInt32LE(credsBuf, process.pid, 0);
                sock.on("error", () => {});
                sock.destroy();
                tryConnect();
              }
            }
          }
          function onFail() {
            cb(new Error("Problem negotiating cygwin unix socket security"));
          }
          function tryConnect() {
            sock = new Socket;
            sock.on("connect", _onconnect);
            sock.on("data", _ondata);
            sock.on("error", onFail);
            sock.on("end", onFail);
            sock.on("close", onFail);
            sock.connect(port);
          }
        });
      }
    };
  })();
  var WINDOWS_PIPE_REGEX = /^[/\\][/\\]\.[/\\]pipe[/\\].+/;
  function createAgent(path) {
    if (process.platform === "win32" && !WINDOWS_PIPE_REGEX.test(path))
      return new CygwinAgent(path);
    return new OpenSSHAgent(path);
  }
  var AgentProtocol = (() => {
    const SSH_AGENTC_REQUEST_IDENTITIES = 11;
    const SSH_AGENTC_SIGN_REQUEST = 13;
    const SSH_AGENT_FAILURE = 5;
    const SSH_AGENT_IDENTITIES_ANSWER = 12;
    const SSH_AGENT_SIGN_RESPONSE = 14;
    const SSH_AGENT_RSA_SHA2_256 = 1 << 1;
    const SSH_AGENT_RSA_SHA2_512 = 1 << 2;
    const ROLE_CLIENT = 0;
    const ROLE_SERVER = 1;
    function processResponses(protocol) {
      let ret;
      while (protocol[SYM_REQS].length) {
        const nextResponse = protocol[SYM_REQS][0][SYM_RESP];
        if (nextResponse === undefined)
          break;
        protocol[SYM_REQS].shift();
        ret = protocol.push(nextResponse);
      }
      return ret;
    }
    const SYM_TYPE = Symbol("Inbound Request Type");
    const SYM_RESP = Symbol("Inbound Request Response");
    const SYM_CTX = Symbol("Inbound Request Context");

    class AgentInboundRequest {
      constructor(type, ctx) {
        this[SYM_TYPE] = type;
        this[SYM_RESP] = undefined;
        this[SYM_CTX] = ctx;
      }
      hasResponded() {
        return this[SYM_RESP] !== undefined;
      }
      getType() {
        return this[SYM_TYPE];
      }
      getContext() {
        return this[SYM_CTX];
      }
    }
    function respond(protocol, req, data) {
      req[SYM_RESP] = data;
      return processResponses(protocol);
    }
    function cleanup(protocol) {
      protocol[SYM_BUFFER] = null;
      if (protocol[SYM_MODE] === ROLE_CLIENT) {
        const reqs = protocol[SYM_REQS];
        if (reqs && reqs.length) {
          protocol[SYM_REQS] = [];
          for (const req of reqs)
            req.cb(new Error("No reply from server"));
        }
      }
      try {
        protocol.end();
      } catch {}
      setImmediate(() => {
        if (!protocol[SYM_ENDED])
          protocol.emit("end");
        if (!protocol[SYM_CLOSED])
          protocol.emit("close");
      });
    }
    function onClose() {
      this[SYM_CLOSED] = true;
    }
    function onEnd() {
      this[SYM_ENDED] = true;
    }
    const SYM_REQS = Symbol("Requests");
    const SYM_MODE = Symbol("Agent Protocol Role");
    const SYM_BUFFER = Symbol("Agent Protocol Buffer");
    const SYM_MSGLEN = Symbol("Agent Protocol Current Message Length");
    const SYM_CLOSED = Symbol("Agent Protocol Closed");
    const SYM_ENDED = Symbol("Agent Protocol Ended");
    return class AgentProtocol extends Duplex {
      constructor(isClient) {
        super({ autoDestroy: true, emitClose: false });
        this[SYM_MODE] = isClient ? ROLE_CLIENT : ROLE_SERVER;
        this[SYM_REQS] = [];
        this[SYM_BUFFER] = null;
        this[SYM_MSGLEN] = -1;
        this.once("end", onEnd);
        this.once("close", onClose);
      }
      _read(n) {}
      _write(data, encoding, cb) {
        if (this[SYM_BUFFER] === null)
          this[SYM_BUFFER] = data;
        else
          this[SYM_BUFFER] = concat(this[SYM_BUFFER], data);
        let buffer = this[SYM_BUFFER];
        let bufferLen = buffer.length;
        let p = 0;
        while (p < bufferLen) {
          if (bufferLen < 5)
            break;
          if (this[SYM_MSGLEN] === -1)
            this[SYM_MSGLEN] = readUInt32BE(buffer, p);
          if (bufferLen < 4 + this[SYM_MSGLEN])
            break;
          const msgType = buffer[p += 4];
          ++p;
          if (this[SYM_MODE] === ROLE_CLIENT) {
            if (this[SYM_REQS].length === 0)
              return cb(new Error("Received unexpected message from server"));
            const req = this[SYM_REQS].shift();
            switch (msgType) {
              case SSH_AGENT_FAILURE:
                req.cb(new Error("Agent responded with failure"));
                break;
              case SSH_AGENT_IDENTITIES_ANSWER: {
                if (req.type !== SSH_AGENTC_REQUEST_IDENTITIES)
                  return cb(new Error("Agent responded with wrong message type"));
                binaryParser.init(buffer, p);
                const numKeys = binaryParser.readUInt32BE();
                if (numKeys === undefined) {
                  binaryParser.clear();
                  return cb(new Error("Malformed agent response"));
                }
                const keys = [];
                for (let i = 0;i < numKeys; ++i) {
                  let pubKey = binaryParser.readString();
                  if (pubKey === undefined) {
                    binaryParser.clear();
                    return cb(new Error("Malformed agent response"));
                  }
                  const comment = binaryParser.readString(true);
                  if (comment === undefined) {
                    binaryParser.clear();
                    return cb(new Error("Malformed agent response"));
                  }
                  pubKey = parseKey(pubKey);
                  if (pubKey instanceof Error)
                    continue;
                  pubKey.comment = pubKey.comment || comment;
                  keys.push(pubKey);
                }
                p = binaryParser.pos();
                binaryParser.clear();
                req.cb(null, keys);
                break;
              }
              case SSH_AGENT_SIGN_RESPONSE: {
                if (req.type !== SSH_AGENTC_SIGN_REQUEST)
                  return cb(new Error("Agent responded with wrong message type"));
                binaryParser.init(buffer, p);
                let signature = binaryParser.readString();
                p = binaryParser.pos();
                binaryParser.clear();
                if (signature === undefined)
                  return cb(new Error("Malformed agent response"));
                binaryParser.init(signature, 0);
                binaryParser.readString(true);
                signature = binaryParser.readString();
                binaryParser.clear();
                if (signature === undefined)
                  return cb(new Error("Malformed OpenSSH signature format"));
                req.cb(null, signature);
                break;
              }
              default:
                return cb(new Error("Agent responded with unsupported message type"));
            }
          } else {
            switch (msgType) {
              case SSH_AGENTC_REQUEST_IDENTITIES: {
                const req = new AgentInboundRequest(msgType);
                this[SYM_REQS].push(req);
                this.emit("identities", req);
                break;
              }
              case SSH_AGENTC_SIGN_REQUEST: {
                binaryParser.init(buffer, p);
                let pubKey = binaryParser.readString();
                const data = binaryParser.readString();
                const flagsVal = binaryParser.readUInt32BE();
                p = binaryParser.pos();
                binaryParser.clear();
                if (flagsVal === undefined) {
                  const req = new AgentInboundRequest(msgType);
                  this[SYM_REQS].push(req);
                  return this.failureReply(req);
                }
                pubKey = parseKey(pubKey);
                if (pubKey instanceof Error) {
                  const req = new AgentInboundRequest(msgType);
                  this[SYM_REQS].push(req);
                  return this.failureReply(req);
                }
                const flags = {
                  hash: undefined
                };
                let ctx;
                if (pubKey.type === "ssh-rsa") {
                  if (flagsVal & SSH_AGENT_RSA_SHA2_256) {
                    ctx = "rsa-sha2-256";
                    flags.hash = "sha256";
                  } else if (flagsVal & SSH_AGENT_RSA_SHA2_512) {
                    ctx = "rsa-sha2-512";
                    flags.hash = "sha512";
                  }
                }
                if (ctx === undefined)
                  ctx = pubKey.type;
                const req = new AgentInboundRequest(msgType, ctx);
                this[SYM_REQS].push(req);
                this.emit("sign", req, pubKey, data, flags);
                break;
              }
              default: {
                const req = new AgentInboundRequest(msgType);
                this[SYM_REQS].push(req);
                this.failureReply(req);
              }
            }
          }
          this[SYM_MSGLEN] = -1;
          if (p === bufferLen) {
            this[SYM_BUFFER] = null;
            break;
          } else {
            this[SYM_BUFFER] = buffer = buffer.slice(p);
            bufferLen = buffer.length;
            p = 0;
          }
        }
        cb();
      }
      _destroy(err, cb) {
        cleanup(this);
        cb();
      }
      _final(cb) {
        cleanup(this);
        cb();
      }
      sign(pubKey, data, options, cb) {
        if (this[SYM_MODE] !== ROLE_CLIENT)
          throw new Error("Client-only method called with server role");
        if (typeof options === "function") {
          cb = options;
          options = undefined;
        } else if (typeof options !== "object" || options === null) {
          options = undefined;
        }
        let flags = 0;
        pubKey = parseKey(pubKey);
        if (pubKey instanceof Error)
          throw new Error("Invalid public key argument");
        if (pubKey.type === "ssh-rsa" && options) {
          switch (options.hash) {
            case "sha256":
              flags = SSH_AGENT_RSA_SHA2_256;
              break;
            case "sha512":
              flags = SSH_AGENT_RSA_SHA2_512;
              break;
          }
        }
        pubKey = pubKey.getPublicSSH();
        const type = SSH_AGENTC_SIGN_REQUEST;
        const keyLen = pubKey.length;
        const dataLen = data.length;
        let p = 0;
        const buf = Buffer.allocUnsafe(4 + 1 + 4 + keyLen + 4 + dataLen + 4);
        writeUInt32BE(buf, buf.length - 4, p);
        buf[p += 4] = type;
        writeUInt32BE(buf, keyLen, ++p);
        pubKey.copy(buf, p += 4);
        writeUInt32BE(buf, dataLen, p += keyLen);
        data.copy(buf, p += 4);
        writeUInt32BE(buf, flags, p += dataLen);
        if (typeof cb !== "function")
          cb = noop;
        this[SYM_REQS].push({ type, cb });
        return this.push(buf);
      }
      getIdentities(cb) {
        if (this[SYM_MODE] !== ROLE_CLIENT)
          throw new Error("Client-only method called with server role");
        const type = SSH_AGENTC_REQUEST_IDENTITIES;
        let p = 0;
        const buf = Buffer.allocUnsafe(4 + 1);
        writeUInt32BE(buf, buf.length - 4, p);
        buf[p += 4] = type;
        if (typeof cb !== "function")
          cb = noop;
        this[SYM_REQS].push({ type, cb });
        return this.push(buf);
      }
      failureReply(req) {
        if (this[SYM_MODE] !== ROLE_SERVER)
          throw new Error("Server-only method called with client role");
        if (!(req instanceof AgentInboundRequest))
          throw new Error("Wrong request argument");
        if (req.hasResponded())
          return true;
        let p = 0;
        const buf = Buffer.allocUnsafe(4 + 1);
        writeUInt32BE(buf, buf.length - 4, p);
        buf[p += 4] = SSH_AGENT_FAILURE;
        return respond(this, req, buf);
      }
      getIdentitiesReply(req, keys) {
        if (this[SYM_MODE] !== ROLE_SERVER)
          throw new Error("Server-only method called with client role");
        if (!(req instanceof AgentInboundRequest))
          throw new Error("Wrong request argument");
        if (req.hasResponded())
          return true;
        if (req.getType() !== SSH_AGENTC_REQUEST_IDENTITIES)
          throw new Error("Invalid response to request");
        if (!Array.isArray(keys))
          throw new Error("Keys argument must be an array");
        let totalKeysLen = 4;
        const newKeys = [];
        for (let i = 0;i < keys.length; ++i) {
          const entry = keys[i];
          if (typeof entry !== "object" || entry === null)
            throw new Error(`Invalid key entry: ${entry}`);
          let pubKey;
          let comment;
          if (isParsedKey(entry)) {
            pubKey = entry;
          } else if (isParsedKey(entry.pubKey)) {
            pubKey = entry.pubKey;
          } else {
            if (typeof entry.pubKey !== "object" || entry.pubKey === null)
              continue;
            ({ pubKey, comment } = entry.pubKey);
            pubKey = parseKey(pubKey);
            if (pubKey instanceof Error)
              continue;
          }
          comment = pubKey.comment || comment;
          pubKey = pubKey.getPublicSSH();
          totalKeysLen += 4 + pubKey.length;
          if (comment && typeof comment === "string")
            comment = Buffer.from(comment);
          else if (!Buffer.isBuffer(comment))
            comment = EMPTY_BUF;
          totalKeysLen += 4 + comment.length;
          newKeys.push({ pubKey, comment });
        }
        let p = 0;
        const buf = Buffer.allocUnsafe(4 + 1 + totalKeysLen);
        writeUInt32BE(buf, buf.length - 4, p);
        buf[p += 4] = SSH_AGENT_IDENTITIES_ANSWER;
        writeUInt32BE(buf, newKeys.length, ++p);
        p += 4;
        for (let i = 0;i < newKeys.length; ++i) {
          const { pubKey, comment } = newKeys[i];
          writeUInt32BE(buf, pubKey.length, p);
          pubKey.copy(buf, p += 4);
          writeUInt32BE(buf, comment.length, p += pubKey.length);
          p += 4;
          if (comment.length) {
            comment.copy(buf, p);
            p += comment.length;
          }
        }
        return respond(this, req, buf);
      }
      signReply(req, signature) {
        if (this[SYM_MODE] !== ROLE_SERVER)
          throw new Error("Server-only method called with client role");
        if (!(req instanceof AgentInboundRequest))
          throw new Error("Wrong request argument");
        if (req.hasResponded())
          return true;
        if (req.getType() !== SSH_AGENTC_SIGN_REQUEST)
          throw new Error("Invalid response to request");
        if (!Buffer.isBuffer(signature))
          throw new Error("Signature argument must be a Buffer");
        if (signature.length === 0)
          throw new Error("Signature argument must be non-empty");
        let p = 0;
        const sigFormat = req.getContext();
        const sigFormatLen = Buffer.byteLength(sigFormat);
        const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + sigFormatLen + 4 + signature.length);
        writeUInt32BE(buf, buf.length - 4, p);
        buf[p += 4] = SSH_AGENT_SIGN_RESPONSE;
        writeUInt32BE(buf, 4 + sigFormatLen + 4 + signature.length, ++p);
        writeUInt32BE(buf, sigFormatLen, p += 4);
        buf.utf8Write(sigFormat, p += 4, sigFormatLen);
        writeUInt32BE(buf, signature.length, p += sigFormatLen);
        signature.copy(buf, p += 4);
        return respond(this, req, buf);
      }
    };
  })();
  var SYM_AGENT = /* @__PURE__ */ Symbol("Agent");
  var SYM_AGENT_KEYS = /* @__PURE__ */ Symbol("Agent Keys");
  var SYM_AGENT_KEYS_IDX = /* @__PURE__ */ Symbol("Agent Keys Index");
  var SYM_AGENT_CBS = /* @__PURE__ */ Symbol("Agent Init Callbacks");

  class AgentContext {
    constructor(agent) {
      if (typeof agent === "string")
        agent = createAgent(agent);
      else if (!isAgent(agent))
        throw new Error("Invalid agent argument");
      this[SYM_AGENT] = agent;
      this[SYM_AGENT_KEYS] = null;
      this[SYM_AGENT_KEYS_IDX] = -1;
      this[SYM_AGENT_CBS] = null;
    }
    init(cb) {
      if (typeof cb !== "function")
        cb = noop;
      if (this[SYM_AGENT_KEYS] === null) {
        if (this[SYM_AGENT_CBS] === null) {
          this[SYM_AGENT_CBS] = [cb];
          const doCbs = (...args) => {
            process.nextTick(() => {
              const cbs = this[SYM_AGENT_CBS];
              this[SYM_AGENT_CBS] = null;
              for (const cb of cbs)
                cb(...args);
            });
          };
          this[SYM_AGENT].getIdentities(once((err, keys) => {
            if (err)
              return doCbs(err);
            if (!Array.isArray(keys)) {
              return doCbs(new Error("Agent implementation failed to provide keys"));
            }
            const newKeys = [];
            for (let key of keys) {
              key = parseKey(key);
              if (key instanceof Error) {
                continue;
              }
              newKeys.push(key);
            }
            this[SYM_AGENT_KEYS] = newKeys;
            this[SYM_AGENT_KEYS_IDX] = -1;
            doCbs();
          }));
        } else {
          this[SYM_AGENT_CBS].push(cb);
        }
      } else {
        process.nextTick(cb);
      }
    }
    nextKey() {
      if (this[SYM_AGENT_KEYS] === null || ++this[SYM_AGENT_KEYS_IDX] >= this[SYM_AGENT_KEYS].length) {
        return false;
      }
      return this[SYM_AGENT_KEYS][this[SYM_AGENT_KEYS_IDX]];
    }
    currentKey() {
      if (this[SYM_AGENT_KEYS] === null || this[SYM_AGENT_KEYS_IDX] >= this[SYM_AGENT_KEYS].length) {
        return null;
      }
      return this[SYM_AGENT_KEYS][this[SYM_AGENT_KEYS_IDX]];
    }
    pos() {
      if (this[SYM_AGENT_KEYS] === null || this[SYM_AGENT_KEYS_IDX] >= this[SYM_AGENT_KEYS].length) {
        return -1;
      }
      return this[SYM_AGENT_KEYS_IDX];
    }
    reset() {
      this[SYM_AGENT_KEYS_IDX] = -1;
    }
    sign(...args) {
      this[SYM_AGENT].sign(...args);
    }
  }
  function isAgent(val) {
    return val instanceof BaseAgent;
  }
  module.exports = {
    AgentContext,
    AgentProtocol,
    BaseAgent,
    createAgent,
    CygwinAgent,
    isAgent,
    OpenSSHAgent
  };
});

// node_modules/ssh2/lib/protocol/zlib.js
var require_zlib = __commonJS(function(exports, module) {
  var { kMaxLength } = __require("buffer");
  var {
    createInflate,
    constants: {
      DEFLATE,
      INFLATE,
      Z_DEFAULT_CHUNK,
      Z_DEFAULT_COMPRESSION,
      Z_DEFAULT_MEMLEVEL,
      Z_DEFAULT_STRATEGY,
      Z_DEFAULT_WINDOWBITS,
      Z_PARTIAL_FLUSH
    }
  } = __require("zlib");
  var ZlibHandle = createInflate()._handle.constructor;
  function processCallback() {
    throw new Error("Should not get here");
  }
  function zlibOnError(message, errno, code) {
    const self2 = this._owner;
    const error = new Error(message);
    error.errno = errno;
    error.code = code;
    self2._err = error;
  }
  function _close(engine) {
    if (!engine._handle)
      return;
    engine._handle.close();
    engine._handle = null;
  }

  class Zlib {
    constructor(mode) {
      const windowBits = Z_DEFAULT_WINDOWBITS;
      const level = Z_DEFAULT_COMPRESSION;
      const memLevel = Z_DEFAULT_MEMLEVEL;
      const strategy = Z_DEFAULT_STRATEGY;
      const dictionary = undefined;
      this._err = undefined;
      this._writeState = new Uint32Array(2);
      this._chunkSize = Z_DEFAULT_CHUNK;
      this._maxOutputLength = mode === INFLATE ? 256 * 1024 : kMaxLength;
      this._outBuffer = Buffer.allocUnsafe(this._chunkSize);
      this._outOffset = 0;
      this._handle = new ZlibHandle(mode);
      this._handle._owner = this;
      this._handle.onerror = zlibOnError;
      this._handle.init(windowBits, level, memLevel, strategy, this._writeState, processCallback, dictionary);
    }
    writeSync(chunk, retChunks) {
      const handle = this._handle;
      if (!handle)
        throw new Error("Invalid Zlib instance");
      let availInBefore = chunk.length;
      let availOutBefore = this._chunkSize - this._outOffset;
      let inOff = 0;
      let availOutAfter;
      let availInAfter;
      let buffers;
      let nread = 0;
      const state = this._writeState;
      let buffer = this._outBuffer;
      let offset = this._outOffset;
      const chunkSize = this._chunkSize;
      while (true) {
        handle.writeSync(Z_PARTIAL_FLUSH, chunk, inOff, availInBefore, buffer, offset, availOutBefore);
        if (this._err)
          throw this._err;
        availOutAfter = state[0];
        availInAfter = state[1];
        const inDelta = availInBefore - availInAfter;
        const have = availOutBefore - availOutAfter;
        if (have > 0) {
          nread += have;
          if (nread >= this._maxOutputLength) {
            _close(this);
            throw new Error(`Output length exceeded maximum of ${this._maxOutputLength}`);
          }
          const out = offset === 0 && have === buffer.length ? buffer : buffer.slice(offset, offset + have);
          offset += have;
          if (!buffers)
            buffers = out;
          else if (buffers.push === undefined)
            buffers = [buffers, out];
          else
            buffers.push(out);
        } else if (have !== 0) {
          throw new Error("have should not go down");
        }
        if (availOutAfter === 0 || offset >= chunkSize) {
          availOutBefore = chunkSize;
          offset = 0;
          buffer = Buffer.allocUnsafe(chunkSize);
        }
        if (availOutAfter === 0) {
          inOff += inDelta;
          availInBefore = availInAfter;
        } else {
          break;
        }
      }
      this._outBuffer = buffer;
      this._outOffset = offset;
      if (nread === 0)
        buffers = Buffer.alloc(0);
      if (retChunks) {
        buffers.totalLen = nread;
        return buffers;
      }
      if (buffers.push === undefined)
        return buffers;
      const output = Buffer.allocUnsafe(nread);
      for (let i = 0, p = 0;i < buffers.length; ++i) {
        const buf = buffers[i];
        output.set(buf, p);
        p += buf.length;
      }
      return output;
    }
  }

  class ZlibPacketWriter {
    constructor(protocol) {
      this.allocStart = 0;
      this.allocStartKEX = 0;
      this._protocol = protocol;
      this._zlib = new Zlib(DEFLATE);
    }
    cleanup() {
      if (this._zlib) {
        _close(this._zlib);
        this._zlib = undefined;
      }
    }
    alloc(payloadSize, force) {
      return Buffer.allocUnsafe(payloadSize);
    }
    finalize(payload, force) {
      if (this._zlib === undefined)
        return;
      if (this._protocol._kexinit === undefined || force) {
        const output = this._zlib.writeSync(payload, true);
        const packet = this._protocol._cipher.allocPacket(output.totalLen);
        if (output.push === undefined) {
          packet.set(output, 5);
        } else {
          for (let i = 0, p = 5;i < output.length; ++i) {
            const chunk = output[i];
            packet.set(chunk, p);
            p += chunk.length;
          }
        }
        return packet;
      }
      return payload;
    }
  }

  class PacketWriter {
    constructor(protocol) {
      this.allocStart = 5;
      this.allocStartKEX = 5;
      this._protocol = protocol;
    }
    cleanup() {}
    alloc(payloadSize, force) {
      if (this._protocol._kexinit === undefined || force)
        return this._protocol._cipher.allocPacket(payloadSize);
      return Buffer.allocUnsafe(payloadSize);
    }
    finalize(packet, force) {
      return packet;
    }
  }

  class ZlibPacketReader {
    constructor() {
      this._zlib = new Zlib(INFLATE);
    }
    cleanup() {
      if (this._zlib)
        _close(this._zlib);
    }
    read(data) {
      return this._zlib.writeSync(data, false);
    }
  }

  class PacketReader {
    cleanup() {}
    read(data) {
      return data;
    }
  }
  module.exports = {
    PacketReader,
    PacketWriter,
    ZlibPacketReader,
    ZlibPacketWriter
  };
});

// node_modules/ssh2/lib/protocol/handlers.misc.js
var require_handlers_misc = __commonJS(function(exports, module) {
  var {
    bufferSlice,
    bufferParser,
    doFatalError,
    sigSSHToASN1,
    writeUInt32BE
  } = require_utils();
  var {
    CHANNEL_OPEN_FAILURE,
    COMPAT,
    MESSAGE,
    TERMINAL_MODE
  } = require_constants();
  var {
    parseKey
  } = require_keyParser();
  var TERMINAL_MODE_BY_VALUE = Array.from(Object.entries(TERMINAL_MODE)).reduce((obj, [key, value]) => ({ ...obj, [key]: value }), {});
  module.exports = {
    [MESSAGE.DISCONNECT]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const reason = bufferParser.readUInt32BE();
      const desc = bufferParser.readString(true);
      const lang = bufferParser.readString();
      bufferParser.clear();
      if (lang === undefined) {
        return doFatalError(self2, "Inbound: Malformed DISCONNECT packet");
      }
      self2._debug && self2._debug(`Inbound: Received DISCONNECT (${reason}, "${desc}")`);
      const handler = self2._handlers.DISCONNECT;
      handler && handler(self2, reason, desc);
    },
    [MESSAGE.IGNORE]: (self2, payload) => {
      self2._debug && self2._debug("Inbound: Received IGNORE");
    },
    [MESSAGE.UNIMPLEMENTED]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const seqno = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (seqno === undefined) {
        return doFatalError(self2, "Inbound: Malformed UNIMPLEMENTED packet");
      }
      self2._debug && self2._debug(`Inbound: Received UNIMPLEMENTED (seqno ${seqno})`);
    },
    [MESSAGE.DEBUG]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const display = bufferParser.readBool();
      const msg = bufferParser.readString(true);
      const lang = bufferParser.readString();
      bufferParser.clear();
      if (lang === undefined) {
        return doFatalError(self2, "Inbound: Malformed DEBUG packet");
      }
      self2._debug && self2._debug("Inbound: Received DEBUG");
      const handler = self2._handlers.DEBUG;
      handler && handler(self2, display, msg);
    },
    [MESSAGE.SERVICE_REQUEST]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const name = bufferParser.readString(true);
      bufferParser.clear();
      if (name === undefined) {
        return doFatalError(self2, "Inbound: Malformed SERVICE_REQUEST packet");
      }
      self2._debug && self2._debug(`Inbound: Received SERVICE_REQUEST (${name})`);
      const handler = self2._handlers.SERVICE_REQUEST;
      handler && handler(self2, name);
    },
    [MESSAGE.SERVICE_ACCEPT]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const name = bufferParser.readString(true);
      bufferParser.clear();
      if (name === undefined) {
        return doFatalError(self2, "Inbound: Malformed SERVICE_ACCEPT packet");
      }
      self2._debug && self2._debug(`Inbound: Received SERVICE_ACCEPT (${name})`);
      const handler = self2._handlers.SERVICE_ACCEPT;
      handler && handler(self2, name);
    },
    [MESSAGE.EXT_INFO]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const numExts = bufferParser.readUInt32BE();
      let exts;
      if (numExts !== undefined) {
        exts = [];
        for (let i = 0;i < numExts; ++i) {
          const name = bufferParser.readString(true);
          const data = bufferParser.readString();
          if (data !== undefined) {
            switch (name) {
              case "server-sig-algs": {
                const algs = data.latin1Slice(0, data.length).split(",");
                exts.push({ name, algs });
                continue;
              }
              default:
                continue;
            }
          }
          exts = undefined;
          break;
        }
      }
      bufferParser.clear();
      if (exts === undefined)
        return doFatalError(self2, "Inbound: Malformed EXT_INFO packet");
      self2._debug && self2._debug("Inbound: Received EXT_INFO");
      const handler = self2._handlers.EXT_INFO;
      handler && handler(self2, exts);
    },
    [MESSAGE.USERAUTH_REQUEST]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const user = bufferParser.readString(true);
      const service = bufferParser.readString(true);
      const method = bufferParser.readString(true);
      let methodData;
      let methodDesc;
      switch (method) {
        case "none":
          methodData = null;
          break;
        case "password": {
          const isChange = bufferParser.readBool();
          if (isChange !== undefined) {
            methodData = bufferParser.readString(true);
            if (methodData !== undefined && isChange) {
              const newPassword = bufferParser.readString(true);
              if (newPassword !== undefined)
                methodData = { oldPassword: methodData, newPassword };
              else
                methodData = undefined;
            }
          }
          break;
        }
        case "publickey": {
          const hasSig = bufferParser.readBool();
          if (hasSig !== undefined) {
            const keyAlgo = bufferParser.readString(true);
            let realKeyAlgo = keyAlgo;
            const key = bufferParser.readString();
            let hashAlgo;
            switch (keyAlgo) {
              case "rsa-sha2-256":
                realKeyAlgo = "ssh-rsa";
                hashAlgo = "sha256";
                break;
              case "rsa-sha2-512":
                realKeyAlgo = "ssh-rsa";
                hashAlgo = "sha512";
                break;
            }
            if (hasSig) {
              const blobEnd = bufferParser.pos();
              let signature = bufferParser.readString();
              if (signature !== undefined) {
                if (signature.length > 4 + keyAlgo.length + 4 && signature.utf8Slice(4, 4 + keyAlgo.length) === keyAlgo) {
                  signature = bufferSlice(signature, 4 + keyAlgo.length + 4);
                }
                signature = sigSSHToASN1(signature, realKeyAlgo);
                if (signature) {
                  const sessionID = self2._kex.sessionID;
                  const blob = Buffer.allocUnsafe(4 + sessionID.length + blobEnd);
                  writeUInt32BE(blob, sessionID.length, 0);
                  blob.set(sessionID, 4);
                  blob.set(new Uint8Array(payload.buffer, payload.byteOffset, blobEnd), 4 + sessionID.length);
                  methodData = {
                    keyAlgo: realKeyAlgo,
                    key,
                    signature,
                    blob,
                    hashAlgo
                  };
                }
              }
            } else {
              methodData = {
                keyAlgo: realKeyAlgo,
                key,
                hashAlgo,
                requestedKeyAlgo: keyAlgo
              };
              methodDesc = "publickey -- check";
            }
          }
          break;
        }
        case "hostbased": {
          const keyAlgo = bufferParser.readString(true);
          let realKeyAlgo = keyAlgo;
          const key = bufferParser.readString();
          const localHostname = bufferParser.readString(true);
          const localUsername = bufferParser.readString(true);
          let hashAlgo;
          switch (keyAlgo) {
            case "rsa-sha2-256":
              realKeyAlgo = "ssh-rsa";
              hashAlgo = "sha256";
              break;
            case "rsa-sha2-512":
              realKeyAlgo = "ssh-rsa";
              hashAlgo = "sha512";
              break;
          }
          const blobEnd = bufferParser.pos();
          let signature = bufferParser.readString();
          if (signature !== undefined) {
            if (signature.length > 4 + keyAlgo.length + 4 && signature.utf8Slice(4, 4 + keyAlgo.length) === keyAlgo) {
              signature = bufferSlice(signature, 4 + keyAlgo.length + 4);
            }
            signature = sigSSHToASN1(signature, realKeyAlgo);
            if (signature !== undefined) {
              const sessionID = self2._kex.sessionID;
              const blob = Buffer.allocUnsafe(4 + sessionID.length + blobEnd);
              writeUInt32BE(blob, sessionID.length, 0);
              blob.set(sessionID, 4);
              blob.set(new Uint8Array(payload.buffer, payload.byteOffset, blobEnd), 4 + sessionID.length);
              methodData = {
                keyAlgo: realKeyAlgo,
                key,
                signature,
                blob,
                localHostname,
                localUsername,
                hashAlgo
              };
            }
          }
          break;
        }
        case "keyboard-interactive":
          bufferParser.skipString();
          methodData = bufferParser.readList();
          break;
        default:
          if (method !== undefined)
            methodData = bufferParser.readRaw();
      }
      bufferParser.clear();
      if (methodData === undefined) {
        return doFatalError(self2, "Inbound: Malformed USERAUTH_REQUEST packet");
      }
      if (methodDesc === undefined)
        methodDesc = method;
      self2._authsQueue.push(method);
      self2._debug && self2._debug(`Inbound: Received USERAUTH_REQUEST (${methodDesc})`);
      const handler = self2._handlers.USERAUTH_REQUEST;
      handler && handler(self2, user, service, method, methodData);
    },
    [MESSAGE.USERAUTH_FAILURE]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const authMethods = bufferParser.readList();
      const partialSuccess = bufferParser.readBool();
      bufferParser.clear();
      if (partialSuccess === undefined) {
        return doFatalError(self2, "Inbound: Malformed USERAUTH_FAILURE packet");
      }
      self2._debug && self2._debug(`Inbound: Received USERAUTH_FAILURE (${authMethods})`);
      self2._authsQueue.shift();
      const handler = self2._handlers.USERAUTH_FAILURE;
      handler && handler(self2, authMethods, partialSuccess);
    },
    [MESSAGE.USERAUTH_SUCCESS]: (self2, payload) => {
      self2._debug && self2._debug("Inbound: Received USERAUTH_SUCCESS");
      self2._authsQueue.shift();
      const handler = self2._handlers.USERAUTH_SUCCESS;
      handler && handler(self2);
    },
    [MESSAGE.USERAUTH_BANNER]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const msg = bufferParser.readString(true);
      const lang = bufferParser.readString();
      bufferParser.clear();
      if (lang === undefined) {
        return doFatalError(self2, "Inbound: Malformed USERAUTH_BANNER packet");
      }
      self2._debug && self2._debug("Inbound: Received USERAUTH_BANNER");
      const handler = self2._handlers.USERAUTH_BANNER;
      handler && handler(self2, msg);
    },
    60: (self2, payload) => {
      if (!self2._authsQueue.length) {
        self2._debug && self2._debug("Inbound: Received payload type 60 without auth");
        return;
      }
      switch (self2._authsQueue[0]) {
        case "password": {
          bufferParser.init(payload, 1);
          const prompt = bufferParser.readString(true);
          const lang = bufferParser.readString();
          bufferParser.clear();
          if (lang === undefined) {
            return doFatalError(self2, "Inbound: Malformed USERAUTH_PASSWD_CHANGEREQ packet");
          }
          self2._debug && self2._debug("Inbound: Received USERAUTH_PASSWD_CHANGEREQ");
          const handler = self2._handlers.USERAUTH_PASSWD_CHANGEREQ;
          handler && handler(self2, prompt);
          break;
        }
        case "publickey": {
          bufferParser.init(payload, 1);
          const keyAlgo = bufferParser.readString(true);
          const key = bufferParser.readString();
          bufferParser.clear();
          if (key === undefined) {
            return doFatalError(self2, "Inbound: Malformed USERAUTH_PK_OK packet");
          }
          self2._debug && self2._debug("Inbound: Received USERAUTH_PK_OK");
          self2._authsQueue.shift();
          const handler = self2._handlers.USERAUTH_PK_OK;
          handler && handler(self2, keyAlgo, key);
          break;
        }
        case "keyboard-interactive": {
          bufferParser.init(payload, 1);
          const name = bufferParser.readString(true);
          const instructions = bufferParser.readString(true);
          bufferParser.readString();
          const numPrompts = bufferParser.readUInt32BE();
          let prompts;
          if (numPrompts !== undefined) {
            prompts = new Array(numPrompts);
            let i;
            for (i = 0;i < numPrompts; ++i) {
              const prompt = bufferParser.readString(true);
              const echo = bufferParser.readBool();
              if (echo === undefined)
                break;
              prompts[i] = { prompt, echo };
            }
            if (i !== numPrompts)
              prompts = undefined;
          }
          bufferParser.clear();
          if (prompts === undefined) {
            return doFatalError(self2, "Inbound: Malformed USERAUTH_INFO_REQUEST packet");
          }
          self2._debug && self2._debug("Inbound: Received USERAUTH_INFO_REQUEST");
          const handler = self2._handlers.USERAUTH_INFO_REQUEST;
          handler && handler(self2, name, instructions, prompts);
          break;
        }
        default:
          self2._debug && self2._debug("Inbound: Received unexpected payload type 60");
      }
    },
    61: (self2, payload) => {
      if (!self2._authsQueue.length) {
        self2._debug && self2._debug("Inbound: Received payload type 61 without auth");
        return;
      }
      if (self2._authsQueue[0] !== "keyboard-interactive") {
        return doFatalError(self2, "Inbound: Received unexpected payload type 61");
      }
      bufferParser.init(payload, 1);
      const numResponses = bufferParser.readUInt32BE();
      let responses;
      if (numResponses !== undefined) {
        responses = new Array(numResponses);
        let i;
        for (i = 0;i < numResponses; ++i) {
          const response = bufferParser.readString(true);
          if (response === undefined)
            break;
          responses[i] = response;
        }
        if (i !== numResponses)
          responses = undefined;
      }
      bufferParser.clear();
      if (responses === undefined) {
        return doFatalError(self2, "Inbound: Malformed USERAUTH_INFO_RESPONSE packet");
      }
      self2._debug && self2._debug("Inbound: Received USERAUTH_INFO_RESPONSE");
      const handler = self2._handlers.USERAUTH_INFO_RESPONSE;
      handler && handler(self2, responses);
    },
    [MESSAGE.GLOBAL_REQUEST]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const name = bufferParser.readString(true);
      const wantReply = bufferParser.readBool();
      let data;
      if (wantReply !== undefined) {
        switch (name) {
          case "tcpip-forward":
          case "cancel-tcpip-forward": {
            const bindAddr = bufferParser.readString(true);
            const bindPort = bufferParser.readUInt32BE();
            if (bindPort !== undefined)
              data = { bindAddr, bindPort };
            break;
          }
          case "streamlocal-forward@openssh.com":
          case "cancel-streamlocal-forward@openssh.com": {
            const socketPath = bufferParser.readString(true);
            if (socketPath !== undefined)
              data = { socketPath };
            break;
          }
          case "no-more-sessions@openssh.com":
            data = null;
            break;
          case "hostkeys-00@openssh.com": {
            data = [];
            while (bufferParser.avail() > 0) {
              const keyRaw = bufferParser.readString();
              if (keyRaw === undefined) {
                data = undefined;
                break;
              }
              const key = parseKey(keyRaw);
              if (!(key instanceof Error))
                data.push(key);
            }
            break;
          }
          default:
            data = bufferParser.readRaw();
        }
      }
      bufferParser.clear();
      if (data === undefined) {
        return doFatalError(self2, "Inbound: Malformed GLOBAL_REQUEST packet");
      }
      self2._debug && self2._debug(`Inbound: GLOBAL_REQUEST (${name})`);
      const handler = self2._handlers.GLOBAL_REQUEST;
      if (handler)
        handler(self2, name, wantReply, data);
      else
        self2.requestFailure();
    },
    [MESSAGE.REQUEST_SUCCESS]: (self2, payload) => {
      const data = payload.length > 1 ? bufferSlice(payload, 1) : null;
      self2._debug && self2._debug("Inbound: REQUEST_SUCCESS");
      const handler = self2._handlers.REQUEST_SUCCESS;
      handler && handler(self2, data);
    },
    [MESSAGE.REQUEST_FAILURE]: (self2, payload) => {
      self2._debug && self2._debug("Inbound: Received REQUEST_FAILURE");
      const handler = self2._handlers.REQUEST_FAILURE;
      handler && handler(self2);
    },
    [MESSAGE.CHANNEL_OPEN]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const type = bufferParser.readString(true);
      const sender = bufferParser.readUInt32BE();
      const window2 = bufferParser.readUInt32BE();
      const packetSize = bufferParser.readUInt32BE();
      let channelInfo;
      switch (type) {
        case "forwarded-tcpip":
        case "direct-tcpip": {
          const destIP = bufferParser.readString(true);
          const destPort = bufferParser.readUInt32BE();
          const srcIP = bufferParser.readString(true);
          const srcPort = bufferParser.readUInt32BE();
          if (srcPort !== undefined) {
            channelInfo = {
              type,
              sender,
              window: window2,
              packetSize,
              data: { destIP, destPort, srcIP, srcPort }
            };
          }
          break;
        }
        case "forwarded-streamlocal@openssh.com":
        case "direct-streamlocal@openssh.com": {
          const socketPath = bufferParser.readString(true);
          if (socketPath !== undefined) {
            channelInfo = {
              type,
              sender,
              window: window2,
              packetSize,
              data: { socketPath }
            };
          }
          break;
        }
        case "x11": {
          const srcIP = bufferParser.readString(true);
          const srcPort = bufferParser.readUInt32BE();
          if (srcPort !== undefined) {
            channelInfo = {
              type,
              sender,
              window: window2,
              packetSize,
              data: { srcIP, srcPort }
            };
          }
          break;
        }
        default:
          channelInfo = {
            type,
            sender,
            window: window2,
            packetSize,
            data: {}
          };
      }
      bufferParser.clear();
      if (channelInfo === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_OPEN packet");
      }
      if (packetSize === 0)
        return doFatalError(self2, "Inbound: Invalid channel packet size");
      self2._debug && self2._debug(`Inbound: CHANNEL_OPEN (s:${sender}, ${type})`);
      const handler = self2._handlers.CHANNEL_OPEN;
      if (handler) {
        handler(self2, channelInfo);
      } else {
        self2.channelOpenFail(channelInfo.sender, CHANNEL_OPEN_FAILURE.ADMINISTRATIVELY_PROHIBITED, "", "");
      }
    },
    [MESSAGE.CHANNEL_OPEN_CONFIRMATION]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      const sender = bufferParser.readUInt32BE();
      const window2 = bufferParser.readUInt32BE();
      const packetSize = bufferParser.readUInt32BE();
      const data = bufferParser.avail() ? bufferParser.readRaw() : undefined;
      bufferParser.clear();
      if (packetSize === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_OPEN_CONFIRMATION packet");
      }
      if (packetSize === 0)
        return doFatalError(self2, "Inbound: Invalid channel packet size");
      self2._debug && self2._debug(`Inbound: CHANNEL_OPEN_CONFIRMATION (r:${recipient}, s:${sender})`);
      const handler = self2._handlers.CHANNEL_OPEN_CONFIRMATION;
      if (handler)
        handler(self2, { recipient, sender, window: window2, packetSize, data });
    },
    [MESSAGE.CHANNEL_OPEN_FAILURE]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      const reason = bufferParser.readUInt32BE();
      const description = bufferParser.readString(true);
      const lang = bufferParser.readString();
      bufferParser.clear();
      if (lang === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_OPEN_FAILURE packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_OPEN_FAILURE (r:${recipient})`);
      const handler = self2._handlers.CHANNEL_OPEN_FAILURE;
      handler && handler(self2, recipient, reason, description);
    },
    [MESSAGE.CHANNEL_WINDOW_ADJUST]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      const bytesToAdd = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (bytesToAdd === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_WINDOW_ADJUST packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_WINDOW_ADJUST (r:${recipient}, ${bytesToAdd})`);
      const handler = self2._handlers.CHANNEL_WINDOW_ADJUST;
      handler && handler(self2, recipient, bytesToAdd);
    },
    [MESSAGE.CHANNEL_DATA]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      const data = bufferParser.readString();
      bufferParser.clear();
      if (data === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_DATA packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_DATA (r:${recipient}, ${data.length})`);
      const handler = self2._handlers.CHANNEL_DATA;
      handler && handler(self2, recipient, data);
    },
    [MESSAGE.CHANNEL_EXTENDED_DATA]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      const type = bufferParser.readUInt32BE();
      const data = bufferParser.readString();
      bufferParser.clear();
      if (data === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_EXTENDED_DATA packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_EXTENDED_DATA (r:${recipient}, ${data.length})`);
      const handler = self2._handlers.CHANNEL_EXTENDED_DATA;
      handler && handler(self2, recipient, data, type);
    },
    [MESSAGE.CHANNEL_EOF]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (recipient === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_EOF packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_EOF (r:${recipient})`);
      const handler = self2._handlers.CHANNEL_EOF;
      handler && handler(self2, recipient);
    },
    [MESSAGE.CHANNEL_CLOSE]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (recipient === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_CLOSE packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_CLOSE (r:${recipient})`);
      const handler = self2._handlers.CHANNEL_CLOSE;
      handler && handler(self2, recipient);
    },
    [MESSAGE.CHANNEL_REQUEST]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      const type = bufferParser.readString(true);
      const wantReply = bufferParser.readBool();
      let data;
      if (wantReply !== undefined) {
        switch (type) {
          case "exit-status":
            data = bufferParser.readUInt32BE();
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ${data})`);
            break;
          case "exit-signal": {
            let signal;
            let coreDumped;
            if (self2._compatFlags & COMPAT.OLD_EXIT) {
              const num = bufferParser.readUInt32BE();
              switch (num) {
                case 1:
                  signal = "HUP";
                  break;
                case 2:
                  signal = "INT";
                  break;
                case 3:
                  signal = "QUIT";
                  break;
                case 6:
                  signal = "ABRT";
                  break;
                case 9:
                  signal = "KILL";
                  break;
                case 14:
                  signal = "ALRM";
                  break;
                case 15:
                  signal = "TERM";
                  break;
                default:
                  if (num !== undefined) {
                    signal = `UNKNOWN (${num})`;
                  }
              }
              coreDumped = false;
            } else {
              signal = bufferParser.readString(true);
              coreDumped = bufferParser.readBool();
              if (coreDumped === undefined)
                signal = undefined;
            }
            const errorMessage = bufferParser.readString(true);
            if (bufferParser.skipString() !== undefined)
              data = { signal, coreDumped, errorMessage };
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ${signal})`);
            break;
          }
          case "pty-req": {
            const term = bufferParser.readString(true);
            const cols = bufferParser.readUInt32BE();
            const rows = bufferParser.readUInt32BE();
            const width = bufferParser.readUInt32BE();
            const height = bufferParser.readUInt32BE();
            const modesBinary = bufferParser.readString();
            if (modesBinary !== undefined) {
              bufferParser.init(modesBinary, 1);
              let modes = {};
              while (bufferParser.avail()) {
                const opcode = bufferParser.readByte();
                if (opcode === TERMINAL_MODE.TTY_OP_END)
                  break;
                const name = TERMINAL_MODE_BY_VALUE[opcode];
                const value = bufferParser.readUInt32BE();
                if (opcode === undefined || name === undefined || value === undefined) {
                  modes = undefined;
                  break;
                }
                modes[name] = value;
              }
              if (modes !== undefined)
                data = { term, cols, rows, width, height, modes };
            }
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type})`);
            break;
          }
          case "window-change": {
            const cols = bufferParser.readUInt32BE();
            const rows = bufferParser.readUInt32BE();
            const width = bufferParser.readUInt32BE();
            const height = bufferParser.readUInt32BE();
            if (height !== undefined)
              data = { cols, rows, width, height };
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type})`);
            break;
          }
          case "x11-req": {
            const single = bufferParser.readBool();
            const protocol = bufferParser.readString(true);
            const cookie = bufferParser.readString();
            const screen = bufferParser.readUInt32BE();
            if (screen !== undefined)
              data = { single, protocol, cookie, screen };
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type})`);
            break;
          }
          case "env": {
            const name = bufferParser.readString(true);
            const value = bufferParser.readString(true);
            if (value !== undefined)
              data = { name, value };
            if (self2._debug) {
              self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ` + `${name}=${value})`);
            }
            break;
          }
          case "shell":
            data = null;
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type})`);
            break;
          case "exec":
            data = bufferParser.readString(true);
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ${data})`);
            break;
          case "subsystem":
            data = bufferParser.readString(true);
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ${data})`);
            break;
          case "signal":
            data = bufferParser.readString(true);
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ${data})`);
            break;
          case "xon-xoff":
            data = bufferParser.readBool();
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type}: ${data})`);
            break;
          case "auth-agent-req@openssh.com":
            data = null;
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type})`);
            break;
          default:
            data = bufferParser.avail() ? bufferParser.readRaw() : null;
            self2._debug && self2._debug(`Inbound: CHANNEL_REQUEST (r:${recipient}, ${type})`);
        }
      }
      bufferParser.clear();
      if (data === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_REQUEST packet");
      }
      const handler = self2._handlers.CHANNEL_REQUEST;
      handler && handler(self2, recipient, type, wantReply, data);
    },
    [MESSAGE.CHANNEL_SUCCESS]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (recipient === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_SUCCESS packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_SUCCESS (r:${recipient})`);
      const handler = self2._handlers.CHANNEL_SUCCESS;
      handler && handler(self2, recipient);
    },
    [MESSAGE.CHANNEL_FAILURE]: (self2, payload) => {
      bufferParser.init(payload, 1);
      const recipient = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (recipient === undefined) {
        return doFatalError(self2, "Inbound: Malformed CHANNEL_FAILURE packet");
      }
      self2._debug && self2._debug(`Inbound: CHANNEL_FAILURE (r:${recipient})`);
      const handler = self2._handlers.CHANNEL_FAILURE;
      handler && handler(self2, recipient);
    }
  };
});

// node_modules/ssh2/lib/protocol/handlers.js
var require_handlers = __commonJS(function(exports, module) {
  var MESSAGE_HANDLERS = new Array(256);
  [
    require_kex().HANDLERS,
    require_handlers_misc()
  ].forEach((handlers) => {
    for (let [type, handler] of Object.entries(handlers)) {
      type = +type;
      if (isFinite(type) && type >= 0 && type < MESSAGE_HANDLERS.length)
        MESSAGE_HANDLERS[type] = handler;
    }
  });
  module.exports = MESSAGE_HANDLERS;
});

// node_modules/ssh2/lib/protocol/kex.js
var require_kex = __commonJS(function(exports, module) {
  var {
    createDiffieHellman,
    createDiffieHellmanGroup,
    createECDH,
    createHash,
    createPublicKey,
    decapsulate,
    diffieHellman,
    encapsulate,
    generateKeyPairSync,
    randomFillSync
  } = __require("crypto");
  var { Ber } = require_lib();
  var {
    COMPAT,
    curve25519Supported,
    DEFAULT_KEX,
    DEFAULT_SERVER_HOST_KEY,
    DEFAULT_CIPHER,
    DEFAULT_MAC,
    DEFAULT_COMPRESSION,
    DISCONNECT_REASON,
    MESSAGE,
    mlkem768x25519Supported
  } = require_constants();
  var {
    CIPHER_INFO,
    createCipher,
    createDecipher,
    MAC_INFO
  } = require_crypto();
  var { parseDERKey } = require_keyParser();
  var {
    bufferFill,
    bufferParser,
    convertSignature,
    doFatalError,
    FastBuffer,
    sigSSHToASN1,
    writeUInt32BE,
    convertToMpint
  } = require_utils();
  var {
    PacketReader,
    PacketWriter,
    ZlibPacketReader,
    ZlibPacketWriter
  } = require_zlib();
  var MESSAGE_HANDLERS;
  var GEX_MIN_BITS = 2048;
  var GEX_MAX_BITS = 8192;
  var EMPTY_BUFFER = Buffer.alloc(0);
  function kexinit(self2) {
    const payload = Buffer.allocUnsafe(1 + 16 + self2._offer.totalSize + 1 + 4);
    self2._offer.copyAllTo(payload, 17);
    self2._debug && self2._debug("Outbound: Sending KEXINIT");
    payload[0] = MESSAGE.KEXINIT;
    randomFillSync(payload, 1, 16);
    bufferFill(payload, 0, payload.length - 5);
    self2._kexinit = payload;
    self2._packetRW.write.allocStart = 0;
    {
      const p = self2._packetRW.write.allocStartKEX;
      const packet = self2._packetRW.write.alloc(payload.length, true);
      packet.set(payload, p);
      self2._cipher.encrypt(self2._packetRW.write.finalize(packet, true));
    }
  }
  function handleKexInit(self2, payload) {
    const init = {
      kex: undefined,
      serverHostKey: undefined,
      cs: {
        cipher: undefined,
        mac: undefined,
        compress: undefined,
        lang: undefined
      },
      sc: {
        cipher: undefined,
        mac: undefined,
        compress: undefined,
        lang: undefined
      }
    };
    bufferParser.init(payload, 17);
    if ((init.kex = bufferParser.readList()) === undefined || (init.serverHostKey = bufferParser.readList()) === undefined || (init.cs.cipher = bufferParser.readList()) === undefined || (init.sc.cipher = bufferParser.readList()) === undefined || (init.cs.mac = bufferParser.readList()) === undefined || (init.sc.mac = bufferParser.readList()) === undefined || (init.cs.compress = bufferParser.readList()) === undefined || (init.sc.compress = bufferParser.readList()) === undefined || (init.cs.lang = bufferParser.readList()) === undefined || (init.sc.lang = bufferParser.readList()) === undefined) {
      bufferParser.clear();
      return doFatalError(self2, "Received malformed KEXINIT", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    const pos = bufferParser.pos();
    const firstFollows = pos < payload.length && payload[pos] === 1;
    bufferParser.clear();
    const local = self2._offer;
    const remote = init;
    const localKex = local.lists.kex.array;
    let clientList;
    let serverList;
    let i;
    const debug = self2._debug;
    debug && debug("Inbound: Handshake in progress");
    debug && debug(`Handshake: (local) KEX method: ${localKex}`);
    debug && debug(`Handshake: (remote) KEX method: ${remote.kex}`);
    let remoteExtInfoEnabled;
    if (self2._server) {
      serverList = localKex;
      clientList = remote.kex;
      remoteExtInfoEnabled = clientList.indexOf("ext-info-c") !== -1;
    } else {
      serverList = remote.kex;
      clientList = localKex;
      remoteExtInfoEnabled = serverList.indexOf("ext-info-s") !== -1;
    }
    if (self2._strictMode === undefined) {
      if (self2._server) {
        self2._strictMode = clientList.indexOf("kex-strict-c-v00@openssh.com") !== -1;
      } else {
        self2._strictMode = serverList.indexOf("kex-strict-s-v00@openssh.com") !== -1;
      }
      if (self2._strictMode) {
        debug && debug("Handshake: strict KEX mode enabled");
        if (self2._decipher.inSeqno !== 1) {
          if (debug)
            debug("Handshake: KEXINIT not first packet in strict KEX mode");
          return doFatalError(self2, "Handshake failed: KEXINIT not first packet in strict KEX mode", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
        }
      }
    }
    for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
      ;
    if (i === clientList.length) {
      debug && debug("Handshake: no matching key exchange algorithm");
      return doFatalError(self2, "Handshake failed: no matching key exchange algorithm", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    init.kex = clientList[i];
    debug && debug(`Handshake: KEX algorithm: ${clientList[i]}`);
    if (firstFollows && (!remote.kex.length || clientList[i] !== remote.kex[0])) {
      self2._skipNextInboundPacket = true;
    }
    const localSrvHostKey = local.lists.serverHostKey.array;
    debug && debug(`Handshake: (local) Host key format: ${localSrvHostKey}`);
    debug && debug(`Handshake: (remote) Host key format: ${remote.serverHostKey}`);
    if (self2._server) {
      serverList = localSrvHostKey;
      clientList = remote.serverHostKey;
    } else {
      serverList = remote.serverHostKey;
      clientList = localSrvHostKey;
    }
    for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
      ;
    if (i === clientList.length) {
      debug && debug("Handshake: No matching host key format");
      return doFatalError(self2, "Handshake failed: no matching host key format", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    init.serverHostKey = clientList[i];
    debug && debug(`Handshake: Host key format: ${clientList[i]}`);
    const localCSCipher = local.lists.cs.cipher.array;
    debug && debug(`Handshake: (local) C->S cipher: ${localCSCipher}`);
    debug && debug(`Handshake: (remote) C->S cipher: ${remote.cs.cipher}`);
    if (self2._server) {
      serverList = localCSCipher;
      clientList = remote.cs.cipher;
    } else {
      serverList = remote.cs.cipher;
      clientList = localCSCipher;
    }
    for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
      ;
    if (i === clientList.length) {
      debug && debug("Handshake: No matching C->S cipher");
      return doFatalError(self2, "Handshake failed: no matching C->S cipher", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    init.cs.cipher = clientList[i];
    debug && debug(`Handshake: C->S Cipher: ${clientList[i]}`);
    const localSCCipher = local.lists.sc.cipher.array;
    debug && debug(`Handshake: (local) S->C cipher: ${localSCCipher}`);
    debug && debug(`Handshake: (remote) S->C cipher: ${remote.sc.cipher}`);
    if (self2._server) {
      serverList = localSCCipher;
      clientList = remote.sc.cipher;
    } else {
      serverList = remote.sc.cipher;
      clientList = localSCCipher;
    }
    for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
      ;
    if (i === clientList.length) {
      debug && debug("Handshake: No matching S->C cipher");
      return doFatalError(self2, "Handshake failed: no matching S->C cipher", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    init.sc.cipher = clientList[i];
    debug && debug(`Handshake: S->C cipher: ${clientList[i]}`);
    const localCSMAC = local.lists.cs.mac.array;
    debug && debug(`Handshake: (local) C->S MAC: ${localCSMAC}`);
    debug && debug(`Handshake: (remote) C->S MAC: ${remote.cs.mac}`);
    if (CIPHER_INFO[init.cs.cipher].authLen > 0) {
      init.cs.mac = "";
      debug && debug("Handshake: C->S MAC: <implicit>");
    } else {
      if (self2._server) {
        serverList = localCSMAC;
        clientList = remote.cs.mac;
      } else {
        serverList = remote.cs.mac;
        clientList = localCSMAC;
      }
      for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
        ;
      if (i === clientList.length) {
        debug && debug("Handshake: No matching C->S MAC");
        return doFatalError(self2, "Handshake failed: no matching C->S MAC", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
      }
      init.cs.mac = clientList[i];
      debug && debug(`Handshake: C->S MAC: ${clientList[i]}`);
    }
    const localSCMAC = local.lists.sc.mac.array;
    debug && debug(`Handshake: (local) S->C MAC: ${localSCMAC}`);
    debug && debug(`Handshake: (remote) S->C MAC: ${remote.sc.mac}`);
    if (CIPHER_INFO[init.sc.cipher].authLen > 0) {
      init.sc.mac = "";
      debug && debug("Handshake: S->C MAC: <implicit>");
    } else {
      if (self2._server) {
        serverList = localSCMAC;
        clientList = remote.sc.mac;
      } else {
        serverList = remote.sc.mac;
        clientList = localSCMAC;
      }
      for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
        ;
      if (i === clientList.length) {
        debug && debug("Handshake: No matching S->C MAC");
        return doFatalError(self2, "Handshake failed: no matching S->C MAC", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
      }
      init.sc.mac = clientList[i];
      debug && debug(`Handshake: S->C MAC: ${clientList[i]}`);
    }
    const localCSCompress = local.lists.cs.compress.array;
    debug && debug(`Handshake: (local) C->S compression: ${localCSCompress}`);
    debug && debug(`Handshake: (remote) C->S compression: ${remote.cs.compress}`);
    if (self2._server) {
      serverList = localCSCompress;
      clientList = remote.cs.compress;
    } else {
      serverList = remote.cs.compress;
      clientList = localCSCompress;
    }
    for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
      ;
    if (i === clientList.length) {
      debug && debug("Handshake: No matching C->S compression");
      return doFatalError(self2, "Handshake failed: no matching C->S compression", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    init.cs.compress = clientList[i];
    debug && debug(`Handshake: C->S compression: ${clientList[i]}`);
    const localSCCompress = local.lists.sc.compress.array;
    debug && debug(`Handshake: (local) S->C compression: ${localSCCompress}`);
    debug && debug(`Handshake: (remote) S->C compression: ${remote.sc.compress}`);
    if (self2._server) {
      serverList = localSCCompress;
      clientList = remote.sc.compress;
    } else {
      serverList = remote.sc.compress;
      clientList = localSCCompress;
    }
    for (i = 0;i < clientList.length && serverList.indexOf(clientList[i]) === -1; ++i)
      ;
    if (i === clientList.length) {
      debug && debug("Handshake: No matching S->C compression");
      return doFatalError(self2, "Handshake failed: no matching S->C compression", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
    }
    init.sc.compress = clientList[i];
    debug && debug(`Handshake: S->C compression: ${clientList[i]}`);
    init.cs.lang = "";
    init.sc.lang = "";
    if (self2._kex) {
      if (!self2._kexinit) {
        kexinit(self2);
      }
      self2._decipher._onPayload = onKEXPayload.bind(self2, { firstPacket: false });
    }
    self2._kex = createKeyExchange(init, self2, payload);
    self2._kex.remoteExtInfoEnabled = remoteExtInfoEnabled;
    self2._kex.start();
  }
  var createKeyExchange = /* @__PURE__ */ (() => {

    class KeyExchange {
      constructor(negotiated, protocol, remoteKexinit) {
        this._protocol = protocol;
        this.sessionID = protocol._kex ? protocol._kex.sessionID : undefined;
        this.negotiated = negotiated;
        this.remoteExtInfoEnabled = false;
        this._step = 1;
        this._public = null;
        this._dh = null;
        this._sentNEWKEYS = false;
        this._receivedNEWKEYS = false;
        this._finished = false;
        this._hostVerified = false;
        this._kexinit = protocol._kexinit;
        this._remoteKexinit = remoteKexinit;
        this._identRaw = protocol._identRaw;
        this._remoteIdentRaw = protocol._remoteIdentRaw;
        this._hostKey = undefined;
        this._dhData = undefined;
        this._sig = undefined;
      }
      finish(scOnly) {
        if (this._finished)
          return false;
        this._finished = true;
        const isServer = this._protocol._server;
        const negotiated = this.negotiated;
        const pubKey = this.convertPublicKey(this._dhData);
        let secret = this.computeSecret(this._dhData);
        if (secret instanceof Error) {
          secret.message = `Error while computing DH secret (${this.type}): ${secret.message}`;
          secret.level = "handshake";
          return doFatalError(this._protocol, secret, DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
        }
        const hash = createHash(this.hashName);
        hashString(hash, isServer ? this._remoteIdentRaw : this._identRaw);
        hashString(hash, isServer ? this._identRaw : this._remoteIdentRaw);
        hashString(hash, isServer ? this._remoteKexinit : this._kexinit);
        hashString(hash, isServer ? this._kexinit : this._remoteKexinit);
        const serverPublicHostKey = isServer ? this._hostKey.getPublicSSH() : this._hostKey;
        hashString(hash, serverPublicHostKey);
        if (this.type === "groupex") {
          const params = this.getDHParams();
          const num = Buffer.allocUnsafe(4);
          writeUInt32BE(num, this._minBits, 0);
          hash.update(num);
          writeUInt32BE(num, this._prefBits, 0);
          hash.update(num);
          writeUInt32BE(num, this._maxBits, 0);
          hash.update(num);
          hashString(hash, params.prime);
          hashString(hash, params.generator);
        }
        hashString(hash, isServer ? pubKey : this.getPublicKey());
        const serverPublicKey = isServer ? this.getPublicKey() : pubKey;
        hashString(hash, serverPublicKey);
        hashString(hash, secret);
        const exchangeHash = hash.digest();
        if (!isServer) {
          bufferParser.init(this._sig, 0);
          const sigType = bufferParser.readString(true);
          if (!sigType) {
            return doFatalError(this._protocol, "Malformed packet while reading signature", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          if (sigType !== negotiated.serverHostKey) {
            return doFatalError(this._protocol, `Wrong signature type: ${sigType}, ` + `expected: ${negotiated.serverHostKey}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          let sigValue = bufferParser.readString();
          bufferParser.clear();
          if (sigValue === undefined) {
            return doFatalError(this._protocol, "Malformed packet while reading signature", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          if (!(sigValue = sigSSHToASN1(sigValue, sigType))) {
            return doFatalError(this._protocol, "Malformed signature", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          let parsedHostKey;
          {
            bufferParser.init(this._hostKey, 0);
            const name = bufferParser.readString(true);
            const hostKey = this._hostKey.slice(bufferParser.pos());
            bufferParser.clear();
            parsedHostKey = parseDERKey(hostKey, name);
            if (parsedHostKey instanceof Error) {
              parsedHostKey.level = "handshake";
              return doFatalError(this._protocol, parsedHostKey, DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            }
          }
          let hashAlgo;
          switch (this.negotiated.serverHostKey) {
            case "rsa-sha2-256":
              hashAlgo = "sha256";
              break;
            case "rsa-sha2-512":
              hashAlgo = "sha512";
              break;
          }
          this._protocol._debug && this._protocol._debug("Verifying signature ...");
          const verified = parsedHostKey.verify(exchangeHash, sigValue, hashAlgo);
          if (verified !== true) {
            if (verified instanceof Error) {
              this._protocol._debug && this._protocol._debug(`Signature verification failed: ${verified.stack}`);
            } else {
              this._protocol._debug && this._protocol._debug("Signature verification failed");
            }
            return doFatalError(this._protocol, "Handshake failed: signature verification failed", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          this._protocol._debug && this._protocol._debug("Verified signature");
        } else {
          let hashAlgo;
          switch (this.negotiated.serverHostKey) {
            case "rsa-sha2-256":
              hashAlgo = "sha256";
              break;
            case "rsa-sha2-512":
              hashAlgo = "sha512";
              break;
          }
          this._protocol._debug && this._protocol._debug("Generating signature ...");
          let signature = this._hostKey.sign(exchangeHash, hashAlgo);
          if (signature instanceof Error) {
            return doFatalError(this._protocol, "Handshake failed: signature generation failed for " + `${this._hostKey.type} host key: ${signature.message}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          signature = convertSignature(signature, this._hostKey.type);
          if (signature === false) {
            return doFatalError(this._protocol, "Handshake failed: signature conversion failed for " + `${this._hostKey.type} host key`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
          }
          const sigType = this.negotiated.serverHostKey;
          const sigTypeLen = Buffer.byteLength(sigType);
          const sigLen = 4 + sigTypeLen + 4 + signature.length;
          let p = this._protocol._packetRW.write.allocStartKEX;
          const packet = this._protocol._packetRW.write.alloc(1 + 4 + serverPublicHostKey.length + 4 + serverPublicKey.length + 4 + sigLen, true);
          packet[p] = MESSAGE.KEXDH_REPLY;
          writeUInt32BE(packet, serverPublicHostKey.length, ++p);
          packet.set(serverPublicHostKey, p += 4);
          writeUInt32BE(packet, serverPublicKey.length, p += serverPublicHostKey.length);
          packet.set(serverPublicKey, p += 4);
          writeUInt32BE(packet, sigLen, p += serverPublicKey.length);
          writeUInt32BE(packet, sigTypeLen, p += 4);
          packet.utf8Write(sigType, p += 4, sigTypeLen);
          writeUInt32BE(packet, signature.length, p += sigTypeLen);
          packet.set(signature, p += 4);
          if (this._protocol._debug) {
            let type;
            switch (this.type) {
              case "group":
                type = "KEXDH_REPLY";
                break;
              case "groupex":
                type = "KEXDH_GEX_REPLY";
                break;
              case "hybrid":
                type = "KEXHYBRID_REPLY";
                break;
              default:
                type = "KEXECDH_REPLY";
            }
            this._protocol._debug(`Outbound: Sending ${type}`);
          }
          this._protocol._cipher.encrypt(this._protocol._packetRW.write.finalize(packet, true));
        }
        if (isServer || !scOnly)
          trySendNEWKEYS(this);
        let hsCipherConfig;
        let hsWrite;
        const completeHandshake = (partial) => {
          if (hsCipherConfig) {
            trySendNEWKEYS(this);
            hsCipherConfig.outbound.seqno = this._protocol._cipher.outSeqno;
            this._protocol._cipher.free();
            this._protocol._cipher = createCipher(hsCipherConfig);
            this._protocol._packetRW.write = hsWrite;
            hsCipherConfig = undefined;
            hsWrite = undefined;
            this._protocol._onHandshakeComplete(negotiated);
            return false;
          }
          if (!this.sessionID)
            this.sessionID = exchangeHash;
          {
            const newSecret = Buffer.allocUnsafe(4 + secret.length);
            writeUInt32BE(newSecret, secret.length, 0);
            newSecret.set(secret, 4);
            secret = newSecret;
          }
          const csCipherInfo = CIPHER_INFO[negotiated.cs.cipher];
          const scCipherInfo = CIPHER_INFO[negotiated.sc.cipher];
          const csIV = generateKEXVal(csCipherInfo.ivLen, this.hashName, secret, exchangeHash, this.sessionID, "A");
          const scIV = generateKEXVal(scCipherInfo.ivLen, this.hashName, secret, exchangeHash, this.sessionID, "B");
          const csKey = generateKEXVal(csCipherInfo.keyLen, this.hashName, secret, exchangeHash, this.sessionID, "C");
          const scKey = generateKEXVal(scCipherInfo.keyLen, this.hashName, secret, exchangeHash, this.sessionID, "D");
          let csMacInfo;
          let csMacKey;
          if (!csCipherInfo.authLen) {
            csMacInfo = MAC_INFO[negotiated.cs.mac];
            csMacKey = generateKEXVal(csMacInfo.len, this.hashName, secret, exchangeHash, this.sessionID, "E");
          }
          let scMacInfo;
          let scMacKey;
          if (!scCipherInfo.authLen) {
            scMacInfo = MAC_INFO[negotiated.sc.mac];
            scMacKey = generateKEXVal(scMacInfo.len, this.hashName, secret, exchangeHash, this.sessionID, "F");
          }
          const config = {
            inbound: {
              onPayload: this._protocol._onPayload,
              seqno: this._protocol._decipher.inSeqno,
              decipherInfo: !isServer ? scCipherInfo : csCipherInfo,
              decipherIV: !isServer ? scIV : csIV,
              decipherKey: !isServer ? scKey : csKey,
              macInfo: !isServer ? scMacInfo : csMacInfo,
              macKey: !isServer ? scMacKey : csMacKey
            },
            outbound: {
              onWrite: this._protocol._onWrite,
              seqno: this._protocol._cipher.outSeqno,
              cipherInfo: isServer ? scCipherInfo : csCipherInfo,
              cipherIV: isServer ? scIV : csIV,
              cipherKey: isServer ? scKey : csKey,
              macInfo: isServer ? scMacInfo : csMacInfo,
              macKey: isServer ? scMacKey : csMacKey
            }
          };
          this._protocol._decipher.free();
          hsCipherConfig = config;
          this._protocol._decipher = createDecipher(config);
          const rw = {
            read: undefined,
            write: undefined
          };
          switch (negotiated.cs.compress) {
            case "zlib":
              if (isServer)
                rw.read = new ZlibPacketReader;
              else
                rw.write = new ZlibPacketWriter(this._protocol);
              break;
            case "zlib@openssh.com":
              if (this._protocol._authenticated) {
                if (isServer)
                  rw.read = new ZlibPacketReader;
                else
                  rw.write = new ZlibPacketWriter(this._protocol);
                break;
              }
            default:
              if (isServer)
                rw.read = new PacketReader;
              else
                rw.write = new PacketWriter(this._protocol);
          }
          switch (negotiated.sc.compress) {
            case "zlib":
              if (isServer)
                rw.write = new ZlibPacketWriter(this._protocol);
              else
                rw.read = new ZlibPacketReader;
              break;
            case "zlib@openssh.com":
              if (this._protocol._authenticated) {
                if (isServer)
                  rw.write = new ZlibPacketWriter(this._protocol);
                else
                  rw.read = new ZlibPacketReader;
                break;
              }
            default:
              if (isServer)
                rw.write = new PacketWriter(this._protocol);
              else
                rw.read = new PacketReader;
          }
          this._protocol._packetRW.read.cleanup();
          this._protocol._packetRW.write.cleanup();
          this._protocol._packetRW.read = rw.read;
          hsWrite = rw.write;
          this._public = null;
          this._dh = null;
          this._kexinit = this._protocol._kexinit = undefined;
          this._remoteKexinit = undefined;
          this._identRaw = undefined;
          this._remoteIdentRaw = undefined;
          this._dhData = undefined;
          this._sig = undefined;
          if (!partial)
            return completeHandshake();
          return false;
        };
        if (isServer || scOnly)
          this.finish = completeHandshake;
        if (!isServer)
          return completeHandshake(scOnly);
      }
      start() {
        if (!this._protocol._server) {
          if (this._protocol._debug) {
            let type;
            switch (this.type) {
              case "group":
                type = "KEXDH_INIT";
                break;
              case "hybrid":
                type = "KEXHYBRID_INIT";
                break;
              default:
                type = "KEXECDH_INIT";
            }
            this._protocol._debug(`Outbound: Sending ${type}`);
          }
          const pubKey = this.getPublicKey();
          let p = this._protocol._packetRW.write.allocStartKEX;
          const packet = this._protocol._packetRW.write.alloc(1 + 4 + pubKey.length, true);
          packet[p] = MESSAGE.KEXDH_INIT;
          writeUInt32BE(packet, pubKey.length, ++p);
          packet.set(pubKey, p += 4);
          this._protocol._cipher.encrypt(this._protocol._packetRW.write.finalize(packet, true));
        }
      }
      getPublicKey() {
        this.generateKeys();
        const key = this._public;
        if (key)
          return this.convertPublicKey(key);
      }
      convertPublicKey(key) {
        let newKey;
        let idx = 0;
        let len = key.length;
        while (key[idx] === 0) {
          ++idx;
          --len;
        }
        if (key[idx] & 128) {
          newKey = Buffer.allocUnsafe(1 + len);
          newKey[0] = 0;
          key.copy(newKey, 1, idx);
          return newKey;
        }
        if (len !== key.length) {
          newKey = Buffer.allocUnsafe(len);
          key.copy(newKey, 0, idx);
          key = newKey;
        }
        return key;
      }
      computeSecret(otherPublicKey) {
        this.generateKeys();
        try {
          return convertToMpint(this._dh.computeSecret(otherPublicKey));
        } catch (ex) {
          return ex;
        }
      }
      parse(payload) {
        const type = payload[0];
        switch (this._step) {
          case 1:
            if (this._protocol._server) {
              if (type !== MESSAGE.KEXDH_INIT) {
                return doFatalError(this._protocol, `Received packet ${type} instead of ${MESSAGE.KEXDH_INIT}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              if (this._protocol._debug) {
                let type;
                switch (this.type) {
                  case "group":
                    type = "KEXDH_INIT";
                    break;
                  case "hybrid":
                    type = "KEXHYBRID_INIT";
                    break;
                  default:
                    type = "KEXECDH_INIT";
                }
                this._protocol._debug(`Received ${type}`);
              }
              bufferParser.init(payload, 1);
              const dhData = bufferParser.readString();
              bufferParser.clear();
              if (dhData === undefined) {
                return doFatalError(this._protocol, "Received malformed KEX*_INIT", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              this._dhData = dhData;
              let hostKey = this._protocol._hostKeys[this.negotiated.serverHostKey];
              if (Array.isArray(hostKey))
                hostKey = hostKey[0];
              this._hostKey = hostKey;
              this.finish();
            } else {
              if (type !== MESSAGE.KEXDH_REPLY) {
                return doFatalError(this._protocol, `Received packet ${type} instead of ${MESSAGE.KEXDH_REPLY}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              this._protocol._debug && this._protocol._debug("Received DH Reply");
              bufferParser.init(payload, 1);
              let hostPubKey;
              let dhData;
              let sig;
              if ((hostPubKey = bufferParser.readString()) === undefined || (dhData = bufferParser.readString()) === undefined || (sig = bufferParser.readString()) === undefined) {
                bufferParser.clear();
                return doFatalError(this._protocol, "Received malformed KEX*_REPLY", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              bufferParser.clear();
              bufferParser.init(hostPubKey, 0);
              const hostPubKeyType = bufferParser.readString(true);
              bufferParser.clear();
              if (hostPubKeyType === undefined) {
                return doFatalError(this._protocol, "Received malformed host public key", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              if (hostPubKeyType !== this.negotiated.serverHostKey) {
                switch (this.negotiated.serverHostKey) {
                  case "rsa-sha2-256":
                  case "rsa-sha2-512":
                    if (hostPubKeyType === "ssh-rsa")
                      break;
                  default:
                    return doFatalError(this._protocol, "Host key does not match negotiated type", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
                }
              }
              this._hostKey = hostPubKey;
              this._dhData = dhData;
              this._sig = sig;
              let checked = false;
              let ret;
              if (this._protocol._hostVerifier === undefined) {
                ret = true;
                this._protocol._debug && this._protocol._debug("Host accepted by default (no verification)");
              } else {
                ret = this._protocol._hostVerifier(hostPubKey, (permitted) => {
                  if (checked)
                    return;
                  checked = true;
                  if (permitted === false) {
                    this._protocol._debug && this._protocol._debug("Host denied (verification failed)");
                    return doFatalError(this._protocol, "Host denied (verification failed)", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
                  }
                  this._protocol._debug && this._protocol._debug("Host accepted (verified)");
                  this._hostVerified = true;
                  if (this._receivedNEWKEYS)
                    this.finish();
                  else
                    trySendNEWKEYS(this);
                });
              }
              if (ret === undefined) {
                ++this._step;
                return;
              }
              checked = true;
              if (ret === false) {
                this._protocol._debug && this._protocol._debug("Host denied (verification failed)");
                return doFatalError(this._protocol, "Host denied (verification failed)", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              this._protocol._debug && this._protocol._debug("Host accepted (verified)");
              this._hostVerified = true;
              trySendNEWKEYS(this);
            }
            ++this._step;
            break;
          case 2:
            if (type !== MESSAGE.NEWKEYS) {
              return doFatalError(this._protocol, `Received packet ${type} instead of ${MESSAGE.NEWKEYS}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            }
            this._protocol._debug && this._protocol._debug("Inbound: NEWKEYS");
            this._receivedNEWKEYS = true;
            if (this._protocol._strictMode)
              this._protocol._decipher.inSeqno = 0;
            ++this._step;
            return this.finish(!this._protocol._server && !this._hostVerified);
          default:
            return doFatalError(this._protocol, `Received unexpected packet ${type} after NEWKEYS`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
        }
      }
    }

    class Curve25519Exchange extends KeyExchange {
      constructor(hashName, ...args) {
        super(...args);
        this.type = "25519";
        this.hashName = hashName;
        this._keys = null;
      }
      generateKeys() {
        if (!this._keys)
          this._keys = generateKeyPairSync("x25519");
      }
      getPublicKey() {
        this.generateKeys();
        const key = this._keys.publicKey.export({ type: "spki", format: "der" });
        return key.slice(-32);
      }
      convertPublicKey(key) {
        let newKey;
        let idx = 0;
        let len = key.length;
        while (key[idx] === 0) {
          ++idx;
          --len;
        }
        if (key.length === 32)
          return key;
        if (len !== key.length) {
          newKey = Buffer.allocUnsafe(len);
          key.copy(newKey, 0, idx);
          key = newKey;
        }
        return key;
      }
      computeSecret(otherPublicKey) {
        this.generateKeys();
        try {
          const asnWriter = new Ber.Writer;
          asnWriter.startSequence();
          asnWriter.startSequence();
          asnWriter.writeOID("1.3.101.110");
          asnWriter.endSequence();
          asnWriter.startSequence(Ber.BitString);
          asnWriter.writeByte(0);
          asnWriter._ensure(otherPublicKey.length);
          otherPublicKey.copy(asnWriter._buf, asnWriter._offset, 0, otherPublicKey.length);
          asnWriter._offset += otherPublicKey.length;
          asnWriter.endSequence();
          asnWriter.endSequence();
          return convertToMpint(diffieHellman({
            privateKey: this._keys.privateKey,
            publicKey: createPublicKey({
              key: asnWriter.buffer,
              type: "spki",
              format: "der"
            })
          }));
        } catch (ex) {
          return ex;
        }
      }
    }
    const MLKEM768_PUBKEY_LEN = 1184;
    const MLKEM768_CIPHERTEXT_LEN = 1088;
    const MLKEM768_SECRET_LEN = 32;
    const X25519_PUBKEY_LEN = 32;
    const MLKEM768_OID = "2.16.840.1.101.3.4.4.2";
    const exportMLKEMPublic = (publicKey) => {
      const reader = new Ber.Reader(publicKey.export({ type: "spki", format: "der" }));
      if (reader.readSequence() === null)
        throw new Error("Invalid ML-KEM SPKI sequence");
      if (reader.readSequence() === null)
        throw new Error("Invalid ML-KEM algorithm sequence");
      const oid = reader.readOID();
      if (oid !== MLKEM768_OID)
        throw new Error("Unexpected ML-KEM algorithm OID");
      if (reader.peek() !== Ber.BitString)
        throw new Error("Expected ML-KEM public key BIT STRING");
      const bitString = reader.readString(Ber.BitString, true);
      if (!Buffer.isBuffer(bitString) || bitString.length !== MLKEM768_PUBKEY_LEN + 1 || bitString[0] !== 0) {
        throw new Error("Invalid ML-KEM public key encoding");
      }
      return bitString.slice(1);
    };
    const importMLKEMPublic = (rawPublicKey) => {
      const writer = new Ber.Writer;
      writer.startSequence();
      writer.startSequence();
      writer.writeOID(MLKEM768_OID);
      writer.endSequence();
      writer.startSequence(Ber.BitString);
      writer.writeByte(0);
      writer._ensure(rawPublicKey.length);
      rawPublicKey.copy(writer._buf, writer._offset);
      writer._offset += rawPublicKey.length;
      writer.endSequence();
      writer.endSequence();
      return createPublicKey({ key: writer.buffer, type: "spki", format: "der" });
    };
    const exportX25519Public = (publicKey) => {
      const der = publicKey.export({ type: "spki", format: "der" });
      const raw = der.slice(-X25519_PUBKEY_LEN);
      if (raw.length !== X25519_PUBKEY_LEN)
        throw new Error("Invalid X25519 public key");
      return raw;
    };
    const importX25519Public = (rawPublicKey) => {
      const writer = new Ber.Writer;
      writer.startSequence();
      writer.startSequence();
      writer.writeOID("1.3.101.110");
      writer.endSequence();
      writer.startSequence(Ber.BitString);
      writer.writeByte(0);
      writer._ensure(rawPublicKey.length);
      rawPublicKey.copy(writer._buf, writer._offset);
      writer._offset += rawPublicKey.length;
      writer.endSequence();
      writer.endSequence();
      return createPublicKey({ key: writer.buffer, type: "spki", format: "der" });
    };

    class MLKEM25519Exchange extends KeyExchange {
      constructor(hashName, ...args) {
        super(...args);
        this.type = "hybrid";
        this.hashName = hashName;
        this._keys = null;
      }
      generateKeys() {
        if (!this._keys) {
          this._keys = {
            mlkem: generateKeyPairSync("ml-kem-768"),
            x25519: generateKeyPairSync("x25519")
          };
        }
      }
      getPublicKey() {
        this.generateKeys();
        if (this._protocol._server)
          return this._public;
        return Buffer.concat([
          exportMLKEMPublic(this._keys.mlkem.publicKey),
          exportX25519Public(this._keys.x25519.publicKey)
        ]);
      }
      convertPublicKey(key) {
        return key;
      }
      computeSecret(otherPublicKey) {
        try {
          this.generateKeys();
          let mlkemSecret;
          let x25519Secret;
          if (this._protocol._server) {
            const expectedLen = MLKEM768_PUBKEY_LEN + X25519_PUBKEY_LEN;
            if (!Buffer.isBuffer(otherPublicKey) || otherPublicKey.length !== expectedLen) {
              throw new Error("Invalid hybrid client INIT");
            }
            const mlkemPublicRaw = otherPublicKey.slice(0, MLKEM768_PUBKEY_LEN);
            const x25519Public = otherPublicKey.slice(MLKEM768_PUBKEY_LEN);
            const mlkemPublic = importMLKEMPublic(mlkemPublicRaw);
            const result = encapsulate(mlkemPublic);
            if (result.ciphertext.length !== MLKEM768_CIPHERTEXT_LEN || result.sharedKey.length !== MLKEM768_SECRET_LEN) {
              throw new Error("Invalid ML-KEM encapsulation result");
            }
            mlkemSecret = result.sharedKey;
            x25519Secret = diffieHellman({
              privateKey: this._keys.x25519.privateKey,
              publicKey: importX25519Public(x25519Public)
            });
            if (x25519Secret.length !== X25519_PUBKEY_LEN)
              throw new Error("Invalid X25519 shared secret");
            this._public = Buffer.concat([
              result.ciphertext,
              exportX25519Public(this._keys.x25519.publicKey)
            ]);
          } else {
            const expectedLen = MLKEM768_CIPHERTEXT_LEN + X25519_PUBKEY_LEN;
            if (!Buffer.isBuffer(otherPublicKey) || otherPublicKey.length !== expectedLen) {
              throw new Error("Invalid hybrid server REPLY");
            }
            const ciphertext = otherPublicKey.slice(0, MLKEM768_CIPHERTEXT_LEN);
            const x25519Public = otherPublicKey.slice(MLKEM768_CIPHERTEXT_LEN);
            mlkemSecret = decapsulate(this._keys.mlkem.privateKey, ciphertext);
            if (mlkemSecret.length !== MLKEM768_SECRET_LEN)
              throw new Error("Invalid ML-KEM shared secret");
            x25519Secret = diffieHellman({
              privateKey: this._keys.x25519.privateKey,
              publicKey: importX25519Public(x25519Public)
            });
            if (x25519Secret.length !== X25519_PUBKEY_LEN)
              throw new Error("Invalid X25519 shared secret");
          }
          return createHash("sha256").update(mlkemSecret).update(x25519Secret).digest();
        } catch (ex) {
          return ex;
        }
      }
    }

    class ECDHExchange extends KeyExchange {
      constructor(curveName, hashName, ...args) {
        super(...args);
        this.type = "ecdh";
        this.curveName = curveName;
        this.hashName = hashName;
      }
      generateKeys() {
        if (!this._dh) {
          this._dh = createECDH(this.curveName);
          this._public = this._dh.generateKeys();
        }
      }
    }

    class DHGroupExchange extends KeyExchange {
      constructor(hashName, ...args) {
        super(...args);
        this.type = "groupex";
        this.hashName = hashName;
        this._prime = null;
        this._generator = null;
        this._minBits = GEX_MIN_BITS;
        this._prefBits = dhEstimate(this.negotiated);
        if (this._protocol._compatFlags & COMPAT.BUG_DHGEX_LARGE)
          this._prefBits = Math.min(this._prefBits, 4096);
        this._maxBits = GEX_MAX_BITS;
      }
      start() {
        if (this._protocol._server)
          return;
        this._protocol._debug && this._protocol._debug("Outbound: Sending KEXDH_GEX_REQUEST");
        let p = this._protocol._packetRW.write.allocStartKEX;
        const packet = this._protocol._packetRW.write.alloc(1 + 4 + 4 + 4, true);
        packet[p] = MESSAGE.KEXDH_GEX_REQUEST;
        writeUInt32BE(packet, this._minBits, ++p);
        writeUInt32BE(packet, this._prefBits, p += 4);
        writeUInt32BE(packet, this._maxBits, p += 4);
        this._protocol._cipher.encrypt(this._protocol._packetRW.write.finalize(packet, true));
      }
      generateKeys() {
        if (!this._dh && this._prime && this._generator) {
          this._dh = createDiffieHellman(this._prime, this._generator);
          this._public = this._dh.generateKeys();
        }
      }
      setDHParams(prime, generator) {
        if (!Buffer.isBuffer(prime))
          throw new Error("Invalid prime value");
        if (!Buffer.isBuffer(generator))
          throw new Error("Invalid generator value");
        this._prime = prime;
        this._generator = generator;
      }
      getDHParams() {
        if (this._dh) {
          return {
            prime: convertToMpint(this._dh.getPrime()),
            generator: convertToMpint(this._dh.getGenerator())
          };
        }
      }
      parse(payload) {
        const type = payload[0];
        switch (this._step) {
          case 1: {
            if (this._protocol._server) {
              if (type !== MESSAGE.KEXDH_GEX_REQUEST) {
                return doFatalError(this._protocol, `Received packet ${type} instead of ` + MESSAGE.KEXDH_GEX_REQUEST, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              return doFatalError(this._protocol, "Group exchange not implemented for server", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            }
            if (type !== MESSAGE.KEXDH_GEX_GROUP) {
              return doFatalError(this._protocol, `Received packet ${type} instead of ${MESSAGE.KEXDH_GEX_GROUP}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            }
            this._protocol._debug && this._protocol._debug("Received DH GEX Group");
            bufferParser.init(payload, 1);
            let prime;
            let gen;
            if ((prime = bufferParser.readString()) === undefined || (gen = bufferParser.readString()) === undefined) {
              bufferParser.clear();
              return doFatalError(this._protocol, "Received malformed KEXDH_GEX_GROUP", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            }
            bufferParser.clear();
            this.setDHParams(prime, gen);
            this.generateKeys();
            const pubkey = this.getPublicKey();
            this._protocol._debug && this._protocol._debug("Outbound: Sending KEXDH_GEX_INIT");
            let p = this._protocol._packetRW.write.allocStartKEX;
            const packet = this._protocol._packetRW.write.alloc(1 + 4 + pubkey.length, true);
            packet[p] = MESSAGE.KEXDH_GEX_INIT;
            writeUInt32BE(packet, pubkey.length, ++p);
            packet.set(pubkey, p += 4);
            this._protocol._cipher.encrypt(this._protocol._packetRW.write.finalize(packet, true));
            ++this._step;
            break;
          }
          case 2:
            if (this._protocol._server) {
              if (type !== MESSAGE.KEXDH_GEX_INIT) {
                return doFatalError(this._protocol, `Received packet ${type} instead of ${MESSAGE.KEXDH_GEX_INIT}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
              }
              this._protocol._debug && this._protocol._debug("Received DH GEX Init");
              return doFatalError(this._protocol, "Group exchange not implemented for server", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            } else if (type !== MESSAGE.KEXDH_GEX_REPLY) {
              return doFatalError(this._protocol, `Received packet ${type} instead of ${MESSAGE.KEXDH_GEX_REPLY}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
            }
            this._protocol._debug && this._protocol._debug("Received DH GEX Reply");
            this._step = 1;
            payload[0] = MESSAGE.KEXDH_REPLY;
            this.parse = KeyExchange.prototype.parse;
            this.parse(payload);
        }
      }
    }

    class DHExchange extends KeyExchange {
      constructor(groupName, hashName, ...args) {
        super(...args);
        this.type = "group";
        this.groupName = groupName;
        this.hashName = hashName;
      }
      start() {
        if (!this._protocol._server) {
          this._protocol._debug && this._protocol._debug("Outbound: Sending KEXDH_INIT");
          const pubKey = this.getPublicKey();
          let p = this._protocol._packetRW.write.allocStartKEX;
          const packet = this._protocol._packetRW.write.alloc(1 + 4 + pubKey.length, true);
          packet[p] = MESSAGE.KEXDH_INIT;
          writeUInt32BE(packet, pubKey.length, ++p);
          packet.set(pubKey, p += 4);
          this._protocol._cipher.encrypt(this._protocol._packetRW.write.finalize(packet, true));
        }
      }
      generateKeys() {
        if (!this._dh) {
          this._dh = createDiffieHellmanGroup(this.groupName);
          this._public = this._dh.generateKeys();
        }
      }
      getDHParams() {
        if (this._dh) {
          return {
            prime: convertToMpint(this._dh.getPrime()),
            generator: convertToMpint(this._dh.getGenerator())
          };
        }
      }
    }
    return (negotiated, ...args) => {
      if (typeof negotiated !== "object" || negotiated === null)
        throw new Error("Invalid negotiated argument");
      const kexType = negotiated.kex;
      if (typeof kexType === "string") {
        args = [negotiated, ...args];
        switch (kexType) {
          case "mlkem768x25519-sha256":
            if (!mlkem768x25519Supported)
              break;
            return new MLKEM25519Exchange("sha256", ...args);
          case "curve25519-sha256":
          case "curve25519-sha256@libssh.org":
            if (!curve25519Supported)
              break;
            return new Curve25519Exchange("sha256", ...args);
          case "ecdh-sha2-nistp256":
            return new ECDHExchange("prime256v1", "sha256", ...args);
          case "ecdh-sha2-nistp384":
            return new ECDHExchange("secp384r1", "sha384", ...args);
          case "ecdh-sha2-nistp521":
            return new ECDHExchange("secp521r1", "sha512", ...args);
          case "diffie-hellman-group1-sha1":
            return new DHExchange("modp2", "sha1", ...args);
          case "diffie-hellman-group14-sha1":
            return new DHExchange("modp14", "sha1", ...args);
          case "diffie-hellman-group14-sha256":
            return new DHExchange("modp14", "sha256", ...args);
          case "diffie-hellman-group15-sha512":
            return new DHExchange("modp15", "sha512", ...args);
          case "diffie-hellman-group16-sha512":
            return new DHExchange("modp16", "sha512", ...args);
          case "diffie-hellman-group17-sha512":
            return new DHExchange("modp17", "sha512", ...args);
          case "diffie-hellman-group18-sha512":
            return new DHExchange("modp18", "sha512", ...args);
          case "diffie-hellman-group-exchange-sha1":
            return new DHGroupExchange("sha1", ...args);
          case "diffie-hellman-group-exchange-sha256":
            return new DHGroupExchange("sha256", ...args);
        }
        throw new Error(`Unsupported key exchange algorithm: ${kexType}`);
      }
      throw new Error(`Invalid key exchange type: ${kexType}`);
    };
  })();
  var KexInit = /* @__PURE__ */ (() => {
    const KEX_PROPERTY_NAMES = [
      "kex",
      "serverHostKey",
      ["cs", "cipher"],
      ["sc", "cipher"],
      ["cs", "mac"],
      ["sc", "mac"],
      ["cs", "compress"],
      ["sc", "compress"],
      ["cs", "lang"],
      ["sc", "lang"]
    ];
    return class KexInit {
      constructor(obj) {
        if (typeof obj !== "object" || obj === null)
          throw new TypeError("Argument must be an object");
        const lists = {
          kex: undefined,
          serverHostKey: undefined,
          cs: {
            cipher: undefined,
            mac: undefined,
            compress: undefined,
            lang: undefined
          },
          sc: {
            cipher: undefined,
            mac: undefined,
            compress: undefined,
            lang: undefined
          },
          all: undefined
        };
        let totalSize = 0;
        for (const prop of KEX_PROPERTY_NAMES) {
          let base;
          let val;
          let desc;
          let key;
          if (typeof prop === "string") {
            base = lists;
            val = obj[prop];
            desc = key = prop;
          } else {
            const parent = prop[0];
            base = lists[parent];
            key = prop[1];
            val = obj[parent][key];
            desc = `${parent}.${key}`;
          }
          const entry = { array: undefined, buffer: undefined };
          if (Buffer.isBuffer(val)) {
            entry.array = ("" + val).split(",");
            entry.buffer = val;
            totalSize += 4 + val.length;
          } else {
            if (typeof val === "string")
              val = val.split(",");
            if (Array.isArray(val)) {
              entry.array = val;
              entry.buffer = Buffer.from(val.join(","));
            } else {
              throw new TypeError(`Invalid \`${desc}\` type: ${typeof val}`);
            }
            totalSize += 4 + entry.buffer.length;
          }
          base[key] = entry;
        }
        const all = Buffer.allocUnsafe(totalSize);
        lists.all = all;
        let allPos = 0;
        for (const prop of KEX_PROPERTY_NAMES) {
          let data;
          if (typeof prop === "string")
            data = lists[prop].buffer;
          else
            data = lists[prop[0]][prop[1]].buffer;
          allPos = writeUInt32BE(all, data.length, allPos);
          all.set(data, allPos);
          allPos += data.length;
        }
        this.totalSize = totalSize;
        this.lists = lists;
      }
      copyAllTo(buf, offset) {
        const src = this.lists.all;
        if (typeof offset !== "number")
          throw new TypeError(`Invalid offset value: ${typeof offset}`);
        if (buf.length - offset < src.length)
          throw new Error("Insufficient space to copy list");
        buf.set(src, offset);
        return src.length;
      }
    };
  })();
  var hashString = (() => {
    const LEN = Buffer.allocUnsafe(4);
    return (hash, buf) => {
      writeUInt32BE(LEN, buf.length, 0);
      hash.update(LEN);
      hash.update(buf);
    };
  })();
  function generateKEXVal(len, hashName, secret, exchangeHash, sessionID, char) {
    let ret;
    if (len) {
      let digest = createHash(hashName).update(secret).update(exchangeHash).update(char).update(sessionID).digest();
      while (digest.length < len) {
        const chunk = createHash(hashName).update(secret).update(exchangeHash).update(digest).digest();
        const extended = Buffer.allocUnsafe(digest.length + chunk.length);
        extended.set(digest, 0);
        extended.set(chunk, digest.length);
        digest = extended;
      }
      if (digest.length === len)
        ret = digest;
      else
        ret = new FastBuffer(digest.buffer, digest.byteOffset, len);
    } else {
      ret = EMPTY_BUFFER;
    }
    return ret;
  }
  function onKEXPayload(state, payload) {
    if (payload.length === 0) {
      this._debug && this._debug("Inbound: Skipping empty packet payload");
      return;
    }
    if (this._skipNextInboundPacket) {
      this._skipNextInboundPacket = false;
      return;
    }
    payload = this._packetRW.read.read(payload);
    const type = payload[0];
    if (!this._strictMode) {
      switch (type) {
        case MESSAGE.IGNORE:
        case MESSAGE.UNIMPLEMENTED:
        case MESSAGE.DEBUG:
          if (!MESSAGE_HANDLERS)
            MESSAGE_HANDLERS = require_handlers();
          return MESSAGE_HANDLERS[type](this, payload);
      }
    }
    switch (type) {
      case MESSAGE.DISCONNECT:
        if (!MESSAGE_HANDLERS)
          MESSAGE_HANDLERS = require_handlers();
        return MESSAGE_HANDLERS[type](this, payload);
      case MESSAGE.KEXINIT:
        if (!state.firstPacket) {
          return doFatalError(this, "Received extra KEXINIT during handshake", "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
        }
        state.firstPacket = false;
        return handleKexInit(this, payload);
      default:
        if (type < 20 || type > 49) {
          return doFatalError(this, `Received unexpected packet type ${type}`, "handshake", DISCONNECT_REASON.KEY_EXCHANGE_FAILED);
        }
    }
    return this._kex.parse(payload);
  }
  function dhEstimate(neg) {
    const csCipher = CIPHER_INFO[neg.cs.cipher];
    const scCipher = CIPHER_INFO[neg.sc.cipher];
    const bits = Math.max(0, csCipher.sslName === "des-ede3-cbc" ? 14 : csCipher.keyLen, csCipher.blockLen, csCipher.ivLen, scCipher.sslName === "des-ede3-cbc" ? 14 : scCipher.keyLen, scCipher.blockLen, scCipher.ivLen) * 8;
    if (bits <= 112)
      return 2048;
    if (bits <= 128)
      return 3072;
    if (bits <= 192)
      return 7680;
    return 8192;
  }
  function trySendNEWKEYS(kex) {
    if (!kex._sentNEWKEYS) {
      kex._protocol._debug && kex._protocol._debug("Outbound: Sending NEWKEYS");
      const p = kex._protocol._packetRW.write.allocStartKEX;
      const packet = kex._protocol._packetRW.write.alloc(1, true);
      packet[p] = MESSAGE.NEWKEYS;
      kex._protocol._cipher.encrypt(kex._protocol._packetRW.write.finalize(packet, true));
      kex._sentNEWKEYS = true;
      if (kex._protocol._strictMode)
        kex._protocol._cipher.outSeqno = 0;
    }
  }
  module.exports = {
    KexInit,
    kexinit,
    onKEXPayload,
    DEFAULT_KEXINIT_CLIENT: new KexInit({
      kex: DEFAULT_KEX.concat(["ext-info-c", "kex-strict-c-v00@openssh.com"]),
      serverHostKey: DEFAULT_SERVER_HOST_KEY,
      cs: {
        cipher: DEFAULT_CIPHER,
        mac: DEFAULT_MAC,
        compress: DEFAULT_COMPRESSION,
        lang: []
      },
      sc: {
        cipher: DEFAULT_CIPHER,
        mac: DEFAULT_MAC,
        compress: DEFAULT_COMPRESSION,
        lang: []
      }
    }),
    DEFAULT_KEXINIT_SERVER: new KexInit({
      kex: DEFAULT_KEX.filter((name) => !name.includes("-group-exchange-")).concat(["kex-strict-s-v00@openssh.com"]),
      serverHostKey: DEFAULT_SERVER_HOST_KEY,
      cs: {
        cipher: DEFAULT_CIPHER,
        mac: DEFAULT_MAC,
        compress: DEFAULT_COMPRESSION,
        lang: []
      },
      sc: {
        cipher: DEFAULT_CIPHER,
        mac: DEFAULT_MAC,
        compress: DEFAULT_COMPRESSION,
        lang: []
      }
    }),
    HANDLERS: {
      [MESSAGE.KEXINIT]: handleKexInit
    }
  };
});

// node_modules/ssh2/package.json
var require_package = __commonJS(function(exports, module) {
  module.exports = {
    name: "ssh2",
    version: "2.0.0",
    author: "Brian White <mscdex@mscdex.net>",
    description: "SSH2 client and server modules written in pure JavaScript for node.js",
    main: "./lib/index.js",
    engines: {
      node: ">=16.0.0"
    },
    dependencies: {
      asn1: "^0.2.6",
      "bcrypt-pbkdf": "^1.0.2"
    },
    devDependencies: {
      "@mscdex/eslint-config": "^1.1.0",
      eslint: "^7.32.0"
    },
    optionalDependencies: {
      "cpu-features": "~0.0.10",
      nan: "^2.30.0"
    },
    scripts: {
      install: "node install.js",
      rebuild: "node install.js",
      test: "node test/test.js",
      lint: "eslint --cache --report-unused-disable-directives --ext=.js .eslintrc.js examples lib test",
      "lint:fix": "npm run lint -- --fix"
    },
    keywords: [
      "ssh",
      "ssh2",
      "sftp",
      "secure",
      "shell",
      "exec",
      "remote",
      "client"
    ],
    licenses: [
      {
        type: "MIT",
        url: "http://github.com/mscdex/ssh2/raw/master/LICENSE"
      }
    ],
    repository: {
      type: "git",
      url: "http://github.com/mscdex/ssh2.git"
    }
  };
});

// node_modules/ssh2/lib/protocol/Protocol.js
var require_Protocol = __commonJS(function(exports, module) {
  var { inspect } = __require("util");
  var { bindingAvailable, NullCipher, NullDecipher } = require_crypto();
  var {
    COMPAT_CHECKS,
    DISCONNECT_REASON,
    eddsaSupported,
    MESSAGE,
    SIGNALS,
    TERMINAL_MODE
  } = require_constants();
  var {
    DEFAULT_KEXINIT_CLIENT,
    DEFAULT_KEXINIT_SERVER,
    KexInit,
    kexinit,
    onKEXPayload
  } = require_kex();
  var {
    parseKey
  } = require_keyParser();
  var MESSAGE_HANDLERS = require_handlers();
  var {
    bufferCopy,
    bufferFill,
    bufferSlice,
    convertSignature,
    sendPacket,
    writeUInt32BE
  } = require_utils();
  var {
    PacketReader,
    PacketWriter,
    ZlibPacketReader,
    ZlibPacketWriter
  } = require_zlib();
  var MODULE_VER = require_package().version;
  var VALID_DISCONNECT_REASONS = new Map(Object.values(DISCONNECT_REASON).map((n) => [n, 1]));
  var IDENT_RAW = Buffer.from(`SSH-2.0-ssh2js${MODULE_VER}`);
  var IDENT = Buffer.from(`${IDENT_RAW}\r
`);
  var MAX_LINE_LEN = 8192;
  var MAX_LINES = 1024;
  var PING_PAYLOAD = Buffer.from([
    MESSAGE.GLOBAL_REQUEST,
    0,
    0,
    0,
    21,
    107,
    101,
    101,
    112,
    97,
    108,
    105,
    118,
    101,
    64,
    111,
    112,
    101,
    110,
    115,
    115,
    104,
    46,
    99,
    111,
    109,
    1
  ]);
  var NO_TERMINAL_MODES_BUFFER = Buffer.from([TERMINAL_MODE.TTY_OP_END]);
  function noop() {}

  class Protocol {
    constructor(config) {
      const onWrite = config.onWrite;
      if (typeof onWrite !== "function")
        throw new Error("Missing onWrite function");
      this._onWrite = (data) => {
        onWrite(data);
      };
      const onError = config.onError;
      if (typeof onError !== "function")
        throw new Error("Missing onError function");
      this._onError = (err) => {
        onError(err);
      };
      const debug = config.debug;
      this._debug = typeof debug === "function" ? (msg) => {
        debug(msg);
      } : undefined;
      const onHeader = config.onHeader;
      this._onHeader = typeof onHeader === "function" ? (...args) => {
        onHeader(...args);
      } : noop;
      const onPacket = config.onPacket;
      this._onPacket = typeof onPacket === "function" ? () => {
        onPacket();
      } : noop;
      let onHandshakeComplete = config.onHandshakeComplete;
      if (typeof onHandshakeComplete !== "function")
        onHandshakeComplete = noop;
      let firstHandshake;
      this._onHandshakeComplete = (...args) => {
        this._debug && this._debug("Handshake completed");
        if (firstHandshake === undefined)
          firstHandshake = true;
        else
          firstHandshake = false;
        const oldQueue = this._queue;
        if (oldQueue) {
          this._queue = undefined;
          this._debug && this._debug(`Draining outbound queue (${oldQueue.length}) ...`);
          for (let i = 0;i < oldQueue.length; ++i) {
            const data = oldQueue[i];
            let finalized = this._packetRW.write.finalize(data);
            if (finalized === data) {
              const packet = this._cipher.allocPacket(data.length);
              packet.set(data, 5);
              finalized = packet;
            }
            sendPacket(this, finalized);
          }
          this._debug && this._debug("... finished draining outbound queue");
        }
        if (firstHandshake && this._server && this._kex.remoteExtInfoEnabled)
          sendExtInfo(this);
        onHandshakeComplete(...args);
      };
      this._queue = undefined;
      const messageHandlers = config.messageHandlers;
      if (typeof messageHandlers === "object" && messageHandlers !== null)
        this._handlers = messageHandlers;
      else
        this._handlers = {};
      this._onPayload = onPayload.bind(this);
      this._server = !!config.server;
      this._banner = undefined;
      let greeting;
      if (this._server) {
        if (typeof config.hostKeys !== "object" || config.hostKeys === null)
          throw new Error("Missing server host key(s)");
        this._hostKeys = config.hostKeys;
        if (typeof config.greeting === "string" && config.greeting.length) {
          greeting = config.greeting.slice(-2) === `\r
` ? config.greeting : `${config.greeting}\r
`;
        }
        if (typeof config.banner === "string" && config.banner.length) {
          this._banner = config.banner.slice(-2) === `\r
` ? config.banner : `${config.banner}\r
`;
        }
      } else {
        this._hostKeys = undefined;
      }
      let offer = config.offer;
      if (typeof offer !== "object" || offer === null) {
        offer = this._server ? DEFAULT_KEXINIT_SERVER : DEFAULT_KEXINIT_CLIENT;
      } else if (offer.constructor !== KexInit) {
        if (this._server) {
          offer.kex = offer.kex.concat(["kex-strict-s-v00@openssh.com"]);
        } else {
          offer.kex = offer.kex.concat([
            "ext-info-c",
            "kex-strict-c-v00@openssh.com"
          ]);
        }
        offer = new KexInit(offer);
      }
      this._kex = undefined;
      this._strictMode = undefined;
      this._kexinit = undefined;
      this._offer = offer;
      this._cipher = new NullCipher(0, this._onWrite);
      this._decipher = undefined;
      this._skipNextInboundPacket = false;
      this._packetRW = {
        read: new PacketReader,
        write: new PacketWriter(this)
      };
      this._hostVerifier = !this._server && typeof config.hostVerifier === "function" ? config.hostVerifier : undefined;
      this._parse = parseHeader;
      this._buffer = undefined;
      this._authsQueue = [];
      this._authenticated = false;
      this._remoteIdentRaw = undefined;
      let sentIdent;
      if (typeof config.ident === "string") {
        this._identRaw = Buffer.from(`SSH-2.0-${config.ident}`);
        sentIdent = Buffer.allocUnsafe(this._identRaw.length + 2);
        sentIdent.set(this._identRaw, 0);
        sentIdent[sentIdent.length - 2] = 13;
        sentIdent[sentIdent.length - 1] = 10;
      } else if (Buffer.isBuffer(config.ident)) {
        const fullIdent = Buffer.allocUnsafe(8 + config.ident.length);
        fullIdent.latin1Write("SSH-2.0-", 0, 8);
        fullIdent.set(config.ident, 8);
        this._identRaw = fullIdent;
        sentIdent = Buffer.allocUnsafe(fullIdent.length + 2);
        sentIdent.set(fullIdent, 0);
        sentIdent[sentIdent.length - 2] = 13;
        sentIdent[sentIdent.length - 1] = 10;
      } else {
        this._identRaw = IDENT_RAW;
        sentIdent = IDENT;
      }
      this._compatFlags = 0;
      if (this._debug) {
        if (bindingAvailable)
          this._debug("Custom crypto binding available");
        else
          this._debug("Custom crypto binding not available");
      }
      this._debug && this._debug(`Local ident: ${inspect(this._identRaw.toString())}`);
      this.start = () => {
        this.start = undefined;
        if (greeting)
          this._onWrite(greeting);
        this._onWrite(sentIdent);
      };
    }
    _destruct(reason) {
      this._packetRW.read.cleanup();
      this._packetRW.write.cleanup();
      this._cipher && this._cipher.free();
      this._decipher && this._decipher.free();
      if (typeof reason !== "string" || reason.length === 0)
        reason = "fatal error";
      this.parse = () => {
        throw new Error(`Instance unusable after ${reason}`);
      };
      this._onWrite = () => {
        throw new Error(`Instance unusable after ${reason}`);
      };
      this._destruct = undefined;
    }
    cleanup() {
      this._destruct && this._destruct();
    }
    parse(chunk, i, len) {
      while (i < len)
        i = this._parse(chunk, i, len);
    }
    disconnect(reason) {
      const pktLen = 1 + 4 + 4 + 4;
      let p = this._packetRW.write.allocStartKEX;
      const packet = this._packetRW.write.alloc(pktLen, true);
      const end = p + pktLen;
      if (!VALID_DISCONNECT_REASONS.has(reason))
        reason = DISCONNECT_REASON.PROTOCOL_ERROR;
      packet[p] = MESSAGE.DISCONNECT;
      writeUInt32BE(packet, reason, ++p);
      packet.fill(0, p += 4, end);
      this._debug && this._debug(`Outbound: Sending DISCONNECT (${reason})`);
      sendPacket(this, this._packetRW.write.finalize(packet, true), true);
    }
    ping() {
      const p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(PING_PAYLOAD.length);
      packet.set(PING_PAYLOAD, p);
      this._debug && this._debug("Outbound: Sending ping (GLOBAL_REQUEST: keepalive@openssh.com)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    rekey() {
      if (this._kexinit === undefined) {
        this._debug && this._debug("Outbound: Initiated explicit rekey");
        this._queue = [];
        kexinit(this);
      } else {
        this._debug && this._debug("Outbound: Ignoring rekey during handshake");
      }
    }
    requestSuccess(data) {
      let p = this._packetRW.write.allocStart;
      let packet;
      if (Buffer.isBuffer(data)) {
        packet = this._packetRW.write.alloc(1 + data.length);
        packet[p] = MESSAGE.REQUEST_SUCCESS;
        packet.set(data, ++p);
      } else {
        packet = this._packetRW.write.alloc(1);
        packet[p] = MESSAGE.REQUEST_SUCCESS;
      }
      this._debug && this._debug("Outbound: Sending REQUEST_SUCCESS");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    requestFailure() {
      const p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1);
      packet[p] = MESSAGE.REQUEST_FAILURE;
      this._debug && this._debug("Outbound: Sending REQUEST_FAILURE");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelSuccess(chan) {
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4);
      packet[p] = MESSAGE.CHANNEL_SUCCESS;
      writeUInt32BE(packet, chan, ++p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_SUCCESS (r:${chan})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelFailure(chan) {
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4);
      packet[p] = MESSAGE.CHANNEL_FAILURE;
      writeUInt32BE(packet, chan, ++p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_FAILURE (r:${chan})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelEOF(chan) {
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4);
      packet[p] = MESSAGE.CHANNEL_EOF;
      writeUInt32BE(packet, chan, ++p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_EOF (r:${chan})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelClose(chan) {
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4);
      packet[p] = MESSAGE.CHANNEL_CLOSE;
      writeUInt32BE(packet, chan, ++p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_CLOSE (r:${chan})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelWindowAdjust(chan, amount) {
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4);
      packet[p] = MESSAGE.CHANNEL_WINDOW_ADJUST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, amount, p += 4);
      this._debug && this._debug(`Outbound: Sending CHANNEL_WINDOW_ADJUST (r:${chan}, ${amount})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelData(chan, data) {
      const isBuffer = Buffer.isBuffer(data);
      const dataLen = isBuffer ? data.length : Buffer.byteLength(data);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + dataLen);
      packet[p] = MESSAGE.CHANNEL_DATA;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, dataLen, p += 4);
      if (isBuffer)
        packet.set(data, p += 4);
      else
        packet.utf8Write(data, p += 4, dataLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_DATA (r:${chan}, ${dataLen})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelExtData(chan, data, type) {
      const isBuffer = Buffer.isBuffer(data);
      const dataLen = isBuffer ? data.length : Buffer.byteLength(data);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 4 + dataLen);
      packet[p] = MESSAGE.CHANNEL_EXTENDED_DATA;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, type, p += 4);
      writeUInt32BE(packet, dataLen, p += 4);
      if (isBuffer)
        packet.set(data, p += 4);
      else
        packet.utf8Write(data, p += 4, dataLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_EXTENDED_DATA (r:${chan})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelOpenConfirm(remote, local, initWindow, maxPacket) {
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 4 + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN_CONFIRMATION;
      writeUInt32BE(packet, remote, ++p);
      writeUInt32BE(packet, local, p += 4);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN_CONFIRMATION (r:${remote}, l:${local})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    channelOpenFail(remote, reason, desc) {
      if (typeof desc !== "string")
        desc = "";
      const descLen = Buffer.byteLength(desc);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 4 + descLen + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN_FAILURE;
      writeUInt32BE(packet, remote, ++p);
      writeUInt32BE(packet, reason, p += 4);
      writeUInt32BE(packet, descLen, p += 4);
      p += 4;
      if (descLen) {
        packet.utf8Write(desc, p, descLen);
        p += descLen;
      }
      writeUInt32BE(packet, 0, p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN_FAILURE (r:${remote})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    service(name) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const nameLen = Buffer.byteLength(name);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + nameLen);
      packet[p] = MESSAGE.SERVICE_REQUEST;
      writeUInt32BE(packet, nameLen, ++p);
      packet.utf8Write(name, p += 4, nameLen);
      this._debug && this._debug(`Outbound: Sending SERVICE_REQUEST (${name})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authPassword(username, password, newPassword) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const userLen = Buffer.byteLength(username);
      const passLen = Buffer.byteLength(password);
      const newPassLen = newPassword ? Buffer.byteLength(newPassword) : 0;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + userLen + 4 + 14 + 4 + 8 + 1 + 4 + passLen + (newPassword ? 4 + newPassLen : 0));
      packet[p] = MESSAGE.USERAUTH_REQUEST;
      writeUInt32BE(packet, userLen, ++p);
      packet.utf8Write(username, p += 4, userLen);
      writeUInt32BE(packet, 14, p += userLen);
      packet.utf8Write("ssh-connection", p += 4, 14);
      writeUInt32BE(packet, 8, p += 14);
      packet.utf8Write("password", p += 4, 8);
      packet[p += 8] = newPassword ? 1 : 0;
      writeUInt32BE(packet, passLen, ++p);
      if (Buffer.isBuffer(password))
        bufferCopy(password, packet, 0, passLen, p += 4);
      else
        packet.utf8Write(password, p += 4, passLen);
      if (newPassword) {
        writeUInt32BE(packet, newPassLen, p += passLen);
        if (Buffer.isBuffer(newPassword))
          bufferCopy(newPassword, packet, 0, newPassLen, p += 4);
        else
          packet.utf8Write(newPassword, p += 4, newPassLen);
        this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (changed password)");
      } else {
        this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (password)");
      }
      this._authsQueue.push("password");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authPK(username, pubKey, keyAlgo, cbSign) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      pubKey = parseKey(pubKey);
      if (pubKey instanceof Error)
        throw new Error("Invalid key");
      const keyType = pubKey.type;
      pubKey = pubKey.getPublicSSH();
      if (typeof keyAlgo === "function") {
        cbSign = keyAlgo;
        keyAlgo = undefined;
      }
      if (!keyAlgo)
        keyAlgo = keyType;
      const userLen = Buffer.byteLength(username);
      const algoLen = Buffer.byteLength(keyAlgo);
      const pubKeyLen = pubKey.length;
      const sessionID = this._kex.sessionID;
      const sesLen = sessionID.length;
      const payloadLen = (cbSign ? 4 + sesLen : 0) + 1 + 4 + userLen + 4 + 14 + 4 + 9 + 1 + 4 + algoLen + 4 + pubKeyLen;
      let packet;
      let p;
      if (cbSign) {
        packet = Buffer.allocUnsafe(payloadLen);
        p = 0;
        writeUInt32BE(packet, sesLen, p);
        packet.set(sessionID, p += 4);
        p += sesLen;
      } else {
        packet = this._packetRW.write.alloc(payloadLen);
        p = this._packetRW.write.allocStart;
      }
      packet[p] = MESSAGE.USERAUTH_REQUEST;
      writeUInt32BE(packet, userLen, ++p);
      packet.utf8Write(username, p += 4, userLen);
      writeUInt32BE(packet, 14, p += userLen);
      packet.utf8Write("ssh-connection", p += 4, 14);
      writeUInt32BE(packet, 9, p += 14);
      packet.utf8Write("publickey", p += 4, 9);
      packet[p += 9] = cbSign ? 1 : 0;
      writeUInt32BE(packet, algoLen, ++p);
      packet.utf8Write(keyAlgo, p += 4, algoLen);
      writeUInt32BE(packet, pubKeyLen, p += algoLen);
      packet.set(pubKey, p += 4);
      if (!cbSign) {
        this._authsQueue.push("publickey");
        this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (publickey -- check)");
        sendPacket(this, this._packetRW.write.finalize(packet));
        return;
      }
      cbSign(packet, (signature) => {
        signature = convertSignature(signature, keyType);
        if (signature === false)
          throw new Error("Error while converting handshake signature");
        const sigLen = signature.length;
        p = this._packetRW.write.allocStart;
        packet = this._packetRW.write.alloc(1 + 4 + userLen + 4 + 14 + 4 + 9 + 1 + 4 + algoLen + 4 + pubKeyLen + 4 + 4 + algoLen + 4 + sigLen);
        packet[p] = MESSAGE.USERAUTH_REQUEST;
        writeUInt32BE(packet, userLen, ++p);
        packet.utf8Write(username, p += 4, userLen);
        writeUInt32BE(packet, 14, p += userLen);
        packet.utf8Write("ssh-connection", p += 4, 14);
        writeUInt32BE(packet, 9, p += 14);
        packet.utf8Write("publickey", p += 4, 9);
        packet[p += 9] = 1;
        writeUInt32BE(packet, algoLen, ++p);
        packet.utf8Write(keyAlgo, p += 4, algoLen);
        writeUInt32BE(packet, pubKeyLen, p += algoLen);
        packet.set(pubKey, p += 4);
        writeUInt32BE(packet, 4 + algoLen + 4 + sigLen, p += pubKeyLen);
        writeUInt32BE(packet, algoLen, p += 4);
        packet.utf8Write(keyAlgo, p += 4, algoLen);
        writeUInt32BE(packet, sigLen, p += algoLen);
        packet.set(signature, p += 4);
        this._authsQueue.push("publickey");
        this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (publickey)");
        sendPacket(this, this._packetRW.write.finalize(packet));
      });
    }
    authHostbased(username, pubKey, hostname, userlocal, keyAlgo, cbSign) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      pubKey = parseKey(pubKey);
      if (pubKey instanceof Error)
        throw new Error("Invalid key");
      const keyType = pubKey.type;
      pubKey = pubKey.getPublicSSH();
      if (typeof keyAlgo === "function") {
        cbSign = keyAlgo;
        keyAlgo = undefined;
      }
      if (!keyAlgo)
        keyAlgo = keyType;
      const userLen = Buffer.byteLength(username);
      const algoLen = Buffer.byteLength(keyAlgo);
      const pubKeyLen = pubKey.length;
      const sessionID = this._kex.sessionID;
      const sesLen = sessionID.length;
      const hostnameLen = Buffer.byteLength(hostname);
      const userlocalLen = Buffer.byteLength(userlocal);
      const data = Buffer.allocUnsafe(4 + sesLen + 1 + 4 + userLen + 4 + 14 + 4 + 9 + 4 + algoLen + 4 + pubKeyLen + 4 + hostnameLen + 4 + userlocalLen);
      let p = 0;
      writeUInt32BE(data, sesLen, p);
      data.set(sessionID, p += 4);
      data[p += sesLen] = MESSAGE.USERAUTH_REQUEST;
      writeUInt32BE(data, userLen, ++p);
      data.utf8Write(username, p += 4, userLen);
      writeUInt32BE(data, 14, p += userLen);
      data.utf8Write("ssh-connection", p += 4, 14);
      writeUInt32BE(data, 9, p += 14);
      data.utf8Write("hostbased", p += 4, 9);
      writeUInt32BE(data, algoLen, p += 9);
      data.utf8Write(keyAlgo, p += 4, algoLen);
      writeUInt32BE(data, pubKeyLen, p += algoLen);
      data.set(pubKey, p += 4);
      writeUInt32BE(data, hostnameLen, p += pubKeyLen);
      data.utf8Write(hostname, p += 4, hostnameLen);
      writeUInt32BE(data, userlocalLen, p += hostnameLen);
      data.utf8Write(userlocal, p += 4, userlocalLen);
      cbSign(data, (signature) => {
        signature = convertSignature(signature, keyType);
        if (!signature)
          throw new Error("Error while converting handshake signature");
        const sigLen = signature.length;
        const reqDataLen = data.length - sesLen - 4;
        p = this._packetRW.write.allocStart;
        const packet = this._packetRW.write.alloc(reqDataLen + 4 + 4 + algoLen + 4 + sigLen);
        bufferCopy(data, packet, 4 + sesLen, data.length, p);
        writeUInt32BE(packet, 4 + algoLen + 4 + sigLen, p += reqDataLen);
        writeUInt32BE(packet, algoLen, p += 4);
        packet.utf8Write(keyAlgo, p += 4, algoLen);
        writeUInt32BE(packet, sigLen, p += algoLen);
        packet.set(signature, p += 4);
        this._authsQueue.push("hostbased");
        this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (hostbased)");
        sendPacket(this, this._packetRW.write.finalize(packet));
      });
    }
    authKeyboard(username) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const userLen = Buffer.byteLength(username);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + userLen + 4 + 14 + 4 + 20 + 4 + 4);
      packet[p] = MESSAGE.USERAUTH_REQUEST;
      writeUInt32BE(packet, userLen, ++p);
      packet.utf8Write(username, p += 4, userLen);
      writeUInt32BE(packet, 14, p += userLen);
      packet.utf8Write("ssh-connection", p += 4, 14);
      writeUInt32BE(packet, 20, p += 14);
      packet.utf8Write("keyboard-interactive", p += 4, 20);
      writeUInt32BE(packet, 0, p += 20);
      writeUInt32BE(packet, 0, p += 4);
      this._authsQueue.push("keyboard-interactive");
      this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (keyboard-interactive)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authNone(username) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const userLen = Buffer.byteLength(username);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + userLen + 4 + 14 + 4 + 4);
      packet[p] = MESSAGE.USERAUTH_REQUEST;
      writeUInt32BE(packet, userLen, ++p);
      packet.utf8Write(username, p += 4, userLen);
      writeUInt32BE(packet, 14, p += userLen);
      packet.utf8Write("ssh-connection", p += 4, 14);
      writeUInt32BE(packet, 4, p += 14);
      packet.utf8Write("none", p += 4, 4);
      this._authsQueue.push("none");
      this._debug && this._debug("Outbound: Sending USERAUTH_REQUEST (none)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authInfoRes(responses) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let responsesTotalLen = 0;
      let responseLens;
      if (responses) {
        responseLens = new Array(responses.length);
        for (let i = 0;i < responses.length; ++i) {
          const len = Buffer.byteLength(responses[i]);
          responseLens[i] = len;
          responsesTotalLen += 4 + len;
        }
      }
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + responsesTotalLen);
      packet[p] = MESSAGE.USERAUTH_INFO_RESPONSE;
      if (responses) {
        writeUInt32BE(packet, responses.length, ++p);
        p += 4;
        for (let i = 0;i < responses.length; ++i) {
          const len = responseLens[i];
          writeUInt32BE(packet, len, p);
          p += 4;
          if (len) {
            packet.utf8Write(responses[i], p, len);
            p += len;
          }
        }
      } else {
        writeUInt32BE(packet, 0, ++p);
      }
      this._debug && this._debug("Outbound: Sending USERAUTH_INFO_RESPONSE");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    tcpipForward(bindAddr, bindPort, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const addrLen = Buffer.byteLength(bindAddr);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 13 + 1 + 4 + addrLen + 4);
      packet[p] = MESSAGE.GLOBAL_REQUEST;
      writeUInt32BE(packet, 13, ++p);
      packet.utf8Write("tcpip-forward", p += 4, 13);
      packet[p += 13] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, addrLen, ++p);
      packet.utf8Write(bindAddr, p += 4, addrLen);
      writeUInt32BE(packet, bindPort, p += addrLen);
      this._debug && this._debug("Outbound: Sending GLOBAL_REQUEST (tcpip-forward)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    cancelTcpipForward(bindAddr, bindPort, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const addrLen = Buffer.byteLength(bindAddr);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 20 + 1 + 4 + addrLen + 4);
      packet[p] = MESSAGE.GLOBAL_REQUEST;
      writeUInt32BE(packet, 20, ++p);
      packet.utf8Write("cancel-tcpip-forward", p += 4, 20);
      packet[p += 20] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, addrLen, ++p);
      packet.utf8Write(bindAddr, p += 4, addrLen);
      writeUInt32BE(packet, bindPort, p += addrLen);
      this._debug && this._debug("Outbound: Sending GLOBAL_REQUEST (cancel-tcpip-forward)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_streamLocalForward(socketPath, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const socketPathLen = Buffer.byteLength(socketPath);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 31 + 1 + 4 + socketPathLen);
      packet[p] = MESSAGE.GLOBAL_REQUEST;
      writeUInt32BE(packet, 31, ++p);
      packet.utf8Write("streamlocal-forward@openssh.com", p += 4, 31);
      packet[p += 31] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, socketPathLen, ++p);
      packet.utf8Write(socketPath, p += 4, socketPathLen);
      this._debug && this._debug("Outbound: Sending GLOBAL_REQUEST (streamlocal-forward@openssh.com)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_cancelStreamLocalForward(socketPath, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const socketPathLen = Buffer.byteLength(socketPath);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 38 + 1 + 4 + socketPathLen);
      packet[p] = MESSAGE.GLOBAL_REQUEST;
      writeUInt32BE(packet, 38, ++p);
      packet.utf8Write("cancel-streamlocal-forward@openssh.com", p += 4, 38);
      packet[p += 38] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, socketPathLen, ++p);
      packet.utf8Write(socketPath, p += 4, socketPathLen);
      if (this._debug) {
        this._debug("Outbound: Sending GLOBAL_REQUEST " + "(cancel-streamlocal-forward@openssh.com)");
      }
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    directTcpip(chan, initWindow, maxPacket, cfg) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const srcLen = Buffer.byteLength(cfg.srcIP);
      const dstLen = Buffer.byteLength(cfg.dstIP);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 12 + 4 + 4 + 4 + 4 + srcLen + 4 + 4 + dstLen + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 12, ++p);
      packet.utf8Write("direct-tcpip", p += 4, 12);
      writeUInt32BE(packet, chan, p += 12);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      writeUInt32BE(packet, dstLen, p += 4);
      packet.utf8Write(cfg.dstIP, p += 4, dstLen);
      writeUInt32BE(packet, cfg.dstPort, p += dstLen);
      writeUInt32BE(packet, srcLen, p += 4);
      packet.utf8Write(cfg.srcIP, p += 4, srcLen);
      writeUInt32BE(packet, cfg.srcPort, p += srcLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN (r:${chan}, direct-tcpip)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_directStreamLocal(chan, initWindow, maxPacket, cfg) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const pathLen = Buffer.byteLength(cfg.socketPath);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 30 + 4 + 4 + 4 + 4 + pathLen + 4 + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 30, ++p);
      packet.utf8Write("direct-streamlocal@openssh.com", p += 4, 30);
      writeUInt32BE(packet, chan, p += 30);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      writeUInt32BE(packet, pathLen, p += 4);
      packet.utf8Write(cfg.socketPath, p += 4, pathLen);
      bufferFill(packet, 0, p += pathLen, p + 8);
      if (this._debug) {
        this._debug("Outbound: Sending CHANNEL_OPEN " + `(r:${chan}, direct-streamlocal@openssh.com)`);
      }
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_noMoreSessions(wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 28 + 1);
      packet[p] = MESSAGE.GLOBAL_REQUEST;
      writeUInt32BE(packet, 28, ++p);
      packet.utf8Write("no-more-sessions@openssh.com", p += 4, 28);
      packet[p += 28] = wantReply === undefined || wantReply === true ? 1 : 0;
      this._debug && this._debug("Outbound: Sending GLOBAL_REQUEST (no-more-sessions@openssh.com)");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    session(chan, initWindow, maxPacket) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 7 + 4 + 4 + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 7, ++p);
      packet.utf8Write("session", p += 4, 7);
      writeUInt32BE(packet, chan, p += 7);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN (r:${chan}, session)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    windowChange(chan, rows, cols, height, width) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 13 + 1 + 4 + 4 + 4 + 4);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 13, p += 4);
      packet.utf8Write("window-change", p += 4, 13);
      packet[p += 13] = 0;
      writeUInt32BE(packet, cols, ++p);
      writeUInt32BE(packet, rows, p += 4);
      writeUInt32BE(packet, width, p += 4);
      writeUInt32BE(packet, height, p += 4);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, window-change)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    pty(chan, rows, cols, height, width, term, modes, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      if (!term || !term.length)
        term = "vt100";
      if (modes && !Buffer.isBuffer(modes) && !Array.isArray(modes) && typeof modes === "object" && modes !== null) {
        modes = modesToBytes(modes);
      }
      if (!modes || !modes.length)
        modes = NO_TERMINAL_MODES_BUFFER;
      const termLen = term.length;
      const modesLen = modes.length;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 7 + 1 + 4 + termLen + 4 + 4 + 4 + 4 + 4 + modesLen);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 7, p += 4);
      packet.utf8Write("pty-req", p += 4, 7);
      packet[p += 7] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, termLen, ++p);
      packet.utf8Write(term, p += 4, termLen);
      writeUInt32BE(packet, cols, p += termLen);
      writeUInt32BE(packet, rows, p += 4);
      writeUInt32BE(packet, width, p += 4);
      writeUInt32BE(packet, height, p += 4);
      writeUInt32BE(packet, modesLen, p += 4);
      p += 4;
      if (Array.isArray(modes)) {
        for (let i = 0;i < modesLen; ++i)
          packet[p++] = modes[i];
      } else if (Buffer.isBuffer(modes)) {
        packet.set(modes, p);
      }
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, pty-req)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    shell(chan, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 5 + 1);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 5, p += 4);
      packet.utf8Write("shell", p += 4, 5);
      packet[p += 5] = wantReply === undefined || wantReply === true ? 1 : 0;
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, shell)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    exec(chan, cmd, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const isBuf = Buffer.isBuffer(cmd);
      const cmdLen = isBuf ? cmd.length : Buffer.byteLength(cmd);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 4 + 1 + 4 + cmdLen);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 4, p += 4);
      packet.utf8Write("exec", p += 4, 4);
      packet[p += 4] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, cmdLen, ++p);
      if (isBuf)
        packet.set(cmd, p += 4);
      else
        packet.utf8Write(cmd, p += 4, cmdLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, exec: ${cmd})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    signal(chan, signal) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const origSignal = signal;
      signal = signal.toUpperCase();
      if (signal.slice(0, 3) === "SIG")
        signal = signal.slice(3);
      if (SIGNALS[signal] !== 1)
        throw new Error(`Invalid signal: ${origSignal}`);
      const signalLen = signal.length;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 6 + 1 + 4 + signalLen);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 6, p += 4);
      packet.utf8Write("signal", p += 4, 6);
      packet[p += 6] = 0;
      writeUInt32BE(packet, signalLen, ++p);
      packet.utf8Write(signal, p += 4, signalLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, signal: ${signal})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    env(chan, key, val, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const keyLen = Buffer.byteLength(key);
      const isBuf = Buffer.isBuffer(val);
      const valLen = isBuf ? val.length : Buffer.byteLength(val);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 3 + 1 + 4 + keyLen + 4 + valLen);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 3, p += 4);
      packet.utf8Write("env", p += 4, 3);
      packet[p += 3] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, keyLen, ++p);
      packet.utf8Write(key, p += 4, keyLen);
      writeUInt32BE(packet, valLen, p += keyLen);
      if (isBuf)
        packet.set(val, p += 4);
      else
        packet.utf8Write(val, p += 4, valLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, env: ${key}=${val})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    x11Forward(chan, cfg, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const protocol = cfg.protocol;
      const cookie = cfg.cookie;
      const isBufProto = Buffer.isBuffer(protocol);
      const protoLen = isBufProto ? protocol.length : Buffer.byteLength(protocol);
      const isBufCookie = Buffer.isBuffer(cookie);
      const cookieLen = isBufCookie ? cookie.length : Buffer.byteLength(cookie);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 7 + 1 + 1 + 4 + protoLen + 4 + cookieLen + 4);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 7, p += 4);
      packet.utf8Write("x11-req", p += 4, 7);
      packet[p += 7] = wantReply === undefined || wantReply === true ? 1 : 0;
      packet[++p] = cfg.single ? 1 : 0;
      writeUInt32BE(packet, protoLen, ++p);
      if (isBufProto)
        packet.set(protocol, p += 4);
      else
        packet.utf8Write(protocol, p += 4, protoLen);
      writeUInt32BE(packet, cookieLen, p += protoLen);
      if (isBufCookie)
        packet.set(cookie, p += 4);
      else
        packet.latin1Write(cookie, p += 4, cookieLen);
      writeUInt32BE(packet, cfg.screen || 0, p += cookieLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, x11-req)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    subsystem(chan, name, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      const nameLen = Buffer.byteLength(name);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 9 + 1 + 4 + nameLen);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 9, p += 4);
      packet.utf8Write("subsystem", p += 4, 9);
      packet[p += 9] = wantReply === undefined || wantReply === true ? 1 : 0;
      writeUInt32BE(packet, nameLen, ++p);
      packet.utf8Write(name, p += 4, nameLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, subsystem: ${name})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_agentForward(chan, wantReply) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 26 + 1);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 26, p += 4);
      packet.utf8Write("auth-agent-req@openssh.com", p += 4, 26);
      packet[p += 26] = wantReply === undefined || wantReply === true ? 1 : 0;
      if (this._debug) {
        this._debug("Outbound: Sending CHANNEL_REQUEST " + `(r:${chan}, auth-agent-req@openssh.com)`);
      }
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_hostKeysProve(keys) {
      if (this._server)
        throw new Error("Client-only method called in server mode");
      let keysTotal = 0;
      const publicKeys = [];
      for (const key of keys) {
        const publicKey = key.getPublicSSH();
        keysTotal += 4 + publicKey.length;
        publicKeys.push(publicKey);
      }
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 29 + 1 + keysTotal);
      packet[p] = MESSAGE.GLOBAL_REQUEST;
      writeUInt32BE(packet, 29, ++p);
      packet.utf8Write("hostkeys-prove-00@openssh.com", p += 4, 29);
      packet[p += 29] = 1;
      ++p;
      for (const buf of publicKeys) {
        writeUInt32BE(packet, buf.length, p);
        bufferCopy(buf, packet, 0, buf.length, p += 4);
        p += buf.length;
      }
      if (this._debug) {
        this._debug("Outbound: Sending GLOBAL_REQUEST (hostkeys-prove-00@openssh.com)");
      }
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    serviceAccept(svcName) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      const svcNameLen = Buffer.byteLength(svcName);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + svcNameLen);
      packet[p] = MESSAGE.SERVICE_ACCEPT;
      writeUInt32BE(packet, svcNameLen, ++p);
      packet.utf8Write(svcName, p += 4, svcNameLen);
      this._debug && this._debug(`Outbound: Sending SERVICE_ACCEPT (${svcName})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
      if (this._server && this._banner && svcName === "ssh-userauth") {
        const banner = this._banner;
        this._banner = undefined;
        const bannerLen = Buffer.byteLength(banner);
        p = this._packetRW.write.allocStart;
        const packet = this._packetRW.write.alloc(1 + 4 + bannerLen + 4);
        packet[p] = MESSAGE.USERAUTH_BANNER;
        writeUInt32BE(packet, bannerLen, ++p);
        packet.utf8Write(banner, p += 4, bannerLen);
        writeUInt32BE(packet, 0, p += bannerLen);
        this._debug && this._debug("Outbound: Sending USERAUTH_BANNER");
        sendPacket(this, this._packetRW.write.finalize(packet));
      }
    }
    forwardedTcpip(chan, initWindow, maxPacket, cfg) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      const boundAddrLen = Buffer.byteLength(cfg.boundAddr);
      const remoteAddrLen = Buffer.byteLength(cfg.remoteAddr);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 15 + 4 + 4 + 4 + 4 + boundAddrLen + 4 + 4 + remoteAddrLen + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 15, ++p);
      packet.utf8Write("forwarded-tcpip", p += 4, 15);
      writeUInt32BE(packet, chan, p += 15);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      writeUInt32BE(packet, boundAddrLen, p += 4);
      packet.utf8Write(cfg.boundAddr, p += 4, boundAddrLen);
      writeUInt32BE(packet, cfg.boundPort, p += boundAddrLen);
      writeUInt32BE(packet, remoteAddrLen, p += 4);
      packet.utf8Write(cfg.remoteAddr, p += 4, remoteAddrLen);
      writeUInt32BE(packet, cfg.remotePort, p += remoteAddrLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN (r:${chan}, forwarded-tcpip)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    x11(chan, initWindow, maxPacket, cfg) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      const addrLen = Buffer.byteLength(cfg.originAddr);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 3 + 4 + 4 + 4 + 4 + addrLen + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 3, ++p);
      packet.utf8Write("x11", p += 4, 3);
      writeUInt32BE(packet, chan, p += 3);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      writeUInt32BE(packet, addrLen, p += 4);
      packet.utf8Write(cfg.originAddr, p += 4, addrLen);
      writeUInt32BE(packet, cfg.originPort, p += addrLen);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN (r:${chan}, x11)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_authAgent(chan, initWindow, maxPacket) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 22 + 4 + 4 + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 22, ++p);
      packet.utf8Write("auth-agent@openssh.com", p += 4, 22);
      writeUInt32BE(packet, chan, p += 22);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      this._debug && this._debug(`Outbound: Sending CHANNEL_OPEN (r:${chan}, auth-agent@openssh.com)`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    openssh_forwardedStreamLocal(chan, initWindow, maxPacket, cfg) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      const pathLen = Buffer.byteLength(cfg.socketPath);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 33 + 4 + 4 + 4 + 4 + pathLen + 4);
      packet[p] = MESSAGE.CHANNEL_OPEN;
      writeUInt32BE(packet, 33, ++p);
      packet.utf8Write("forwarded-streamlocal@openssh.com", p += 4, 33);
      writeUInt32BE(packet, chan, p += 33);
      writeUInt32BE(packet, initWindow, p += 4);
      writeUInt32BE(packet, maxPacket, p += 4);
      writeUInt32BE(packet, pathLen, p += 4);
      packet.utf8Write(cfg.socketPath, p += 4, pathLen);
      writeUInt32BE(packet, 0, p += pathLen);
      if (this._debug) {
        this._debug("Outbound: Sending CHANNEL_OPEN " + `(r:${chan}, forwarded-streamlocal@openssh.com)`);
      }
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    exitStatus(chan, status) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 11 + 1 + 4);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 11, p += 4);
      packet.utf8Write("exit-status", p += 4, 11);
      packet[p += 11] = 0;
      writeUInt32BE(packet, status, ++p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, exit-status: ${status})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    exitSignal(chan, name, coreDumped, msg) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      const origSignal = name;
      if (typeof origSignal !== "string" || !origSignal)
        throw new Error(`Invalid signal: ${origSignal}`);
      let signal = name.toUpperCase();
      if (signal.slice(0, 3) === "SIG")
        signal = signal.slice(3);
      if (SIGNALS[signal] !== 1)
        throw new Error(`Invalid signal: ${origSignal}`);
      const nameLen = Buffer.byteLength(signal);
      const msgLen = msg ? Buffer.byteLength(msg) : 0;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + 4 + 11 + 1 + 4 + nameLen + 1 + 4 + msgLen + 4);
      packet[p] = MESSAGE.CHANNEL_REQUEST;
      writeUInt32BE(packet, chan, ++p);
      writeUInt32BE(packet, 11, p += 4);
      packet.utf8Write("exit-signal", p += 4, 11);
      packet[p += 11] = 0;
      writeUInt32BE(packet, nameLen, ++p);
      packet.utf8Write(signal, p += 4, nameLen);
      packet[p += nameLen] = coreDumped ? 1 : 0;
      writeUInt32BE(packet, msgLen, ++p);
      p += 4;
      if (msgLen) {
        packet.utf8Write(msg, p, msgLen);
        p += msgLen;
      }
      writeUInt32BE(packet, 0, p);
      this._debug && this._debug(`Outbound: Sending CHANNEL_REQUEST (r:${chan}, exit-signal: ${name})`);
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authFailure(authMethods, isPartial) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      if (this._authsQueue.length === 0)
        throw new Error("No auth in progress");
      let methods;
      if (typeof authMethods === "boolean") {
        isPartial = authMethods;
        authMethods = undefined;
      }
      if (authMethods) {
        methods = [];
        for (let i = 0;i < authMethods.length; ++i) {
          if (authMethods[i].toLowerCase() === "none")
            continue;
          methods.push(authMethods[i]);
        }
        methods = methods.join(",");
      } else {
        methods = "";
      }
      const methodsLen = methods.length;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + methodsLen + 1);
      packet[p] = MESSAGE.USERAUTH_FAILURE;
      writeUInt32BE(packet, methodsLen, ++p);
      packet.utf8Write(methods, p += 4, methodsLen);
      packet[p += methodsLen] = isPartial === true ? 1 : 0;
      this._authsQueue.shift();
      this._debug && this._debug("Outbound: Sending USERAUTH_FAILURE");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authSuccess() {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      if (this._authsQueue.length === 0)
        throw new Error("No auth in progress");
      const p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1);
      packet[p] = MESSAGE.USERAUTH_SUCCESS;
      this._authsQueue.shift();
      this._authenticated = true;
      this._debug && this._debug("Outbound: Sending USERAUTH_SUCCESS");
      sendPacket(this, this._packetRW.write.finalize(packet));
      if (this._kex.negotiated.cs.compress === "zlib@openssh.com")
        this._packetRW.read = new ZlibPacketReader;
      if (this._kex.negotiated.sc.compress === "zlib@openssh.com")
        this._packetRW.write = new ZlibPacketWriter(this);
    }
    authPKOK(keyAlgo, key) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      if (this._authsQueue.length === 0 || this._authsQueue[0] !== "publickey")
        throw new Error('"publickey" auth not in progress');
      const keyAlgoLen = Buffer.byteLength(keyAlgo);
      const keyLen = key.length;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + keyAlgoLen + 4 + keyLen);
      packet[p] = MESSAGE.USERAUTH_PK_OK;
      writeUInt32BE(packet, keyAlgoLen, ++p);
      packet.utf8Write(keyAlgo, p += 4, keyAlgoLen);
      writeUInt32BE(packet, keyLen, p += keyAlgoLen);
      packet.set(key, p += 4);
      this._authsQueue.shift();
      this._debug && this._debug("Outbound: Sending USERAUTH_PK_OK");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authPasswdChg(prompt) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      const promptLen = Buffer.byteLength(prompt);
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + promptLen + 4);
      packet[p] = MESSAGE.USERAUTH_PASSWD_CHANGEREQ;
      writeUInt32BE(packet, promptLen, ++p);
      packet.utf8Write(prompt, p += 4, promptLen);
      writeUInt32BE(packet, 0, p += promptLen);
      this._debug && this._debug("Outbound: Sending USERAUTH_PASSWD_CHANGEREQ");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
    authInfoReq(name, instructions, prompts) {
      if (!this._server)
        throw new Error("Server-only method called in client mode");
      let promptsLen = 0;
      const nameLen = name ? Buffer.byteLength(name) : 0;
      const instrLen = instructions ? Buffer.byteLength(instructions) : 0;
      for (let i = 0;i < prompts.length; ++i)
        promptsLen += 4 + Buffer.byteLength(prompts[i].prompt) + 1;
      let p = this._packetRW.write.allocStart;
      const packet = this._packetRW.write.alloc(1 + 4 + nameLen + 4 + instrLen + 4 + 4 + promptsLen);
      packet[p] = MESSAGE.USERAUTH_INFO_REQUEST;
      writeUInt32BE(packet, nameLen, ++p);
      p += 4;
      if (name) {
        packet.utf8Write(name, p, nameLen);
        p += nameLen;
      }
      writeUInt32BE(packet, instrLen, p);
      p += 4;
      if (instructions) {
        packet.utf8Write(instructions, p, instrLen);
        p += instrLen;
      }
      writeUInt32BE(packet, 0, p);
      writeUInt32BE(packet, prompts.length, p += 4);
      p += 4;
      for (let i = 0;i < prompts.length; ++i) {
        const prompt = prompts[i];
        const promptLen = Buffer.byteLength(prompt.prompt);
        writeUInt32BE(packet, promptLen, p);
        p += 4;
        if (promptLen) {
          packet.utf8Write(prompt.prompt, p, promptLen);
          p += promptLen;
        }
        packet[p++] = prompt.echo ? 1 : 0;
      }
      this._debug && this._debug("Outbound: Sending USERAUTH_INFO_REQUEST");
      sendPacket(this, this._packetRW.write.finalize(packet));
    }
  }
  var RE_IDENT = /^SSH-(2\.0|1\.99)-([^ ]+)(?: (.*))?$/;
  function parseHeader(chunk, p, len) {
    let data;
    let chunkOffset;
    if (this._buffer) {
      data = Buffer.allocUnsafe(this._buffer.length + (len - p));
      data.set(this._buffer, 0);
      if (p === 0) {
        data.set(chunk, this._buffer.length);
      } else {
        data.set(new Uint8Array(chunk.buffer, chunk.byteOffset + p, len - p), this._buffer.length);
      }
      chunkOffset = this._buffer.length;
      p = 0;
    } else {
      data = chunk;
      chunkOffset = 0;
    }
    const op = p;
    let start = p;
    let end = p;
    let needNL = false;
    let lineLen = 0;
    let lines = 0;
    for (;p < data.length; ++p) {
      const ch = data[p];
      if (ch === 13) {
        needNL = true;
        continue;
      }
      if (ch === 10) {
        if (end > start && end - start > 4 && data[start] === 83 && data[start + 1] === 83 && data[start + 2] === 72 && data[start + 3] === 45) {
          const full = data.latin1Slice(op, end + 1);
          const identRaw = start === op ? full : full.slice(start - op);
          const m = RE_IDENT.exec(identRaw);
          if (!m)
            throw new Error("Invalid identification string");
          const header = {
            greeting: start === op ? "" : full.slice(0, start - op),
            identRaw,
            versions: {
              protocol: m[1],
              software: m[2]
            },
            comments: m[3]
          };
          this._remoteIdentRaw = Buffer.from(identRaw);
          this._debug && this._debug(`Remote ident: ${inspect(identRaw)}`);
          this._compatFlags = getCompatFlags(header);
          this._buffer = undefined;
          this._decipher = new NullDecipher(0, onKEXPayload.bind(this, { firstPacket: true }));
          this._parse = parsePacket;
          this._onHeader(header);
          if (!this._destruct) {
            return len;
          }
          kexinit(this);
          return p + 1 - chunkOffset;
        }
        if (this._server)
          throw new Error("Greetings from clients not permitted");
        if (++lines > MAX_LINES)
          throw new Error("Max greeting lines exceeded");
        needNL = false;
        start = p + 1;
        lineLen = 0;
      } else if (needNL) {
        throw new Error("Invalid header: expected newline");
      } else if (++lineLen >= MAX_LINE_LEN) {
        throw new Error("Header line too long");
      }
      end = p;
    }
    if (!this._buffer)
      this._buffer = bufferSlice(data, op);
    return p - chunkOffset;
  }
  function parsePacket(chunk, p, len) {
    return this._decipher.decrypt(chunk, p, len);
  }
  function onPayload(payload) {
    this._onPacket();
    if (payload.length === 0) {
      this._debug && this._debug("Inbound: Skipping empty packet payload");
      return;
    }
    payload = this._packetRW.read.read(payload);
    const type = payload[0];
    if (type === MESSAGE.USERAUTH_SUCCESS && !this._server && !this._authenticated) {
      this._authenticated = true;
      if (this._kex.negotiated.cs.compress === "zlib@openssh.com")
        this._packetRW.write = new ZlibPacketWriter(this);
      if (this._kex.negotiated.sc.compress === "zlib@openssh.com")
        this._packetRW.read = new ZlibPacketReader;
    }
    const handler = MESSAGE_HANDLERS[type];
    if (handler === undefined) {
      this._debug && this._debug(`Inbound: Unsupported message type: ${type}`);
      return;
    }
    return handler(this, payload);
  }
  function getCompatFlags(header) {
    const software = header.versions.software;
    let flags = 0;
    for (const rule of COMPAT_CHECKS) {
      if (typeof rule[0] === "string") {
        if (software === rule[0])
          flags |= rule[1];
      } else if (rule[0].test(software)) {
        flags |= rule[1];
      }
    }
    return flags;
  }
  function modesToBytes(modes) {
    const keys = Object.keys(modes);
    const bytes = Buffer.allocUnsafe(5 * keys.length + 1);
    let b = 0;
    for (let i = 0;i < keys.length; ++i) {
      const key = keys[i];
      if (key === "TTY_OP_END")
        continue;
      const opcode = TERMINAL_MODE[key];
      if (opcode === undefined)
        continue;
      const val = modes[key];
      if (typeof val === "number" && isFinite(val)) {
        bytes[b++] = opcode;
        bytes[b++] = val >>> 24;
        bytes[b++] = val >>> 16;
        bytes[b++] = val >>> 8;
        bytes[b++] = val;
      }
    }
    bytes[b++] = TERMINAL_MODE.TTY_OP_END;
    if (b < bytes.length)
      return bufferSlice(bytes, 0, b);
    return bytes;
  }
  function sendExtInfo(proto) {
    let serverSigAlgs = "ecdsa-sha2-nistp256,ecdsa-sha2-nistp384,ecdsa-sha2-nistp521," + "rsa-sha2-512,rsa-sha2-256,ssh-rsa,ssh-dss";
    if (eddsaSupported)
      serverSigAlgs = `ssh-ed25519,${serverSigAlgs}`;
    const algsLen = Buffer.byteLength(serverSigAlgs);
    let p = proto._packetRW.write.allocStart;
    const packet = proto._packetRW.write.alloc(1 + 4 + 4 + 15 + 4 + algsLen);
    packet[p] = MESSAGE.EXT_INFO;
    writeUInt32BE(packet, 1, ++p);
    writeUInt32BE(packet, 15, p += 4);
    packet.utf8Write("server-sig-algs", p += 4, 15);
    writeUInt32BE(packet, algsLen, p += 15);
    packet.utf8Write(serverSigAlgs, p += 4, algsLen);
    proto._debug && proto._debug("Outbound: Sending EXT_INFO");
    sendPacket(proto, proto._packetRW.write.finalize(packet));
  }
  module.exports = Protocol;
});

// node_modules/ssh2/lib/protocol/node-fs-compat.js
var require_node_fs_compat = __commonJS(function(exports) {
  var assert = __require("assert");
  var { inspect } = __require("util");
  function addNumericalSeparator(val) {
    let res = "";
    let i = val.length;
    const start = val[0] === "-" ? 1 : 0;
    for (;i >= start + 4; i -= 3)
      res = `_${val.slice(i - 3, i)}${res}`;
    return `${val.slice(0, i)}${res}`;
  }
  function oneOf(expected, thing) {
    assert(typeof thing === "string", "`thing` has to be of type string");
    if (Array.isArray(expected)) {
      const len = expected.length;
      assert(len > 0, "At least one expected value needs to be specified");
      expected = expected.map((i) => String(i));
      if (len > 2) {
        return `one of ${thing} ${expected.slice(0, len - 1).join(", ")}, or ` + expected[len - 1];
      } else if (len === 2) {
        return `one of ${thing} ${expected[0]} or ${expected[1]}`;
      }
      return `of ${thing} ${expected[0]}`;
    }
    return `of ${thing} ${String(expected)}`;
  }
  exports.ERR_INTERNAL_ASSERTION = class ERR_INTERNAL_ASSERTION extends Error {
    constructor(message) {
      super();
      Error.captureStackTrace(this, ERR_INTERNAL_ASSERTION);
      const suffix = "This is caused by either a bug in ssh2 " + `or incorrect usage of ssh2 internals.
` + "Please open an issue with this stack trace at " + `https://github.com/mscdex/ssh2/issues
`;
      this.message = message === undefined ? suffix : `${message}
${suffix}`;
    }
  };
  var MAX_32BIT_INT = 2 ** 32;
  var MAX_32BIT_BIGINT = (() => {
    try {
      return new Function("return 2n ** 32n")();
    } catch {}
  })();
  exports.ERR_OUT_OF_RANGE = class ERR_OUT_OF_RANGE extends RangeError {
    constructor(str, range, input, replaceDefaultBoolean) {
      super();
      Error.captureStackTrace(this, ERR_OUT_OF_RANGE);
      assert(range, 'Missing "range" argument');
      let msg = replaceDefaultBoolean ? str : `The value of "${str}" is out of range.`;
      let received;
      if (Number.isInteger(input) && Math.abs(input) > MAX_32BIT_INT) {
        received = addNumericalSeparator(String(input));
      } else if (typeof input === "bigint") {
        received = String(input);
        if (input > MAX_32BIT_BIGINT || input < -MAX_32BIT_BIGINT)
          received = addNumericalSeparator(received);
        received += "n";
      } else {
        received = inspect(input);
      }
      msg += ` It must be ${range}. Received ${received}`;
      this.message = msg;
    }
  };

  class ERR_INVALID_ARG_TYPE extends TypeError {
    constructor(name, expected, actual) {
      super();
      Error.captureStackTrace(this, ERR_INVALID_ARG_TYPE);
      assert(typeof name === "string", `'name' must be a string`);
      let determiner;
      if (typeof expected === "string" && expected.startsWith("not ")) {
        determiner = "must not be";
        expected = expected.replace(/^not /, "");
      } else {
        determiner = "must be";
      }
      let msg;
      if (name.endsWith(" argument")) {
        msg = `The ${name} ${determiner} ${oneOf(expected, "type")}`;
      } else {
        const type = name.includes(".") ? "property" : "argument";
        msg = `The "${name}" ${type} ${determiner} ${oneOf(expected, "type")}`;
      }
      msg += `. Received type ${typeof actual}`;
      this.message = msg;
    }
  }
  exports.ERR_INVALID_ARG_TYPE = ERR_INVALID_ARG_TYPE;
  exports.validateNumber = function validateNumber(value, name) {
    if (typeof value !== "number")
      throw new ERR_INVALID_ARG_TYPE(name, "number", value);
  };
});

// node_modules/ssh2/lib/protocol/SFTP.js
var require_SFTP = __commonJS(function(exports, module) {
  var EventEmitter = __require("events");
  var fs = __require("fs");
  var { constants } = fs;
  var {
    Readable: ReadableStream,
    Writable: WritableStream
  } = __require("stream");
  var { inherits, types: { isDate } } = __require("util");
  var FastBuffer = Buffer[Symbol.species];
  var {
    bufferCopy,
    bufferSlice,
    makeBufferParser,
    writeUInt32BE
  } = require_utils();
  var ATTR = {
    SIZE: 1,
    UIDGID: 2,
    PERMISSIONS: 4,
    ACMODTIME: 8,
    EXTENDED: 2147483648
  };
  var ATTRS_BUF = Buffer.alloc(28);
  var STATUS_CODE = {
    OK: 0,
    EOF: 1,
    NO_SUCH_FILE: 2,
    PERMISSION_DENIED: 3,
    FAILURE: 4,
    BAD_MESSAGE: 5,
    NO_CONNECTION: 6,
    CONNECTION_LOST: 7,
    OP_UNSUPPORTED: 8
  };
  var VALID_STATUS_CODES = new Map(Object.values(STATUS_CODE).map((n) => [n, 1]));
  var STATUS_CODE_STR = {
    [STATUS_CODE.OK]: "No error",
    [STATUS_CODE.EOF]: "End of file",
    [STATUS_CODE.NO_SUCH_FILE]: "No such file or directory",
    [STATUS_CODE.PERMISSION_DENIED]: "Permission denied",
    [STATUS_CODE.FAILURE]: "Failure",
    [STATUS_CODE.BAD_MESSAGE]: "Bad message",
    [STATUS_CODE.NO_CONNECTION]: "No connection",
    [STATUS_CODE.CONNECTION_LOST]: "Connection lost",
    [STATUS_CODE.OP_UNSUPPORTED]: "Operation unsupported"
  };
  var REQUEST = {
    INIT: 1,
    OPEN: 3,
    CLOSE: 4,
    READ: 5,
    WRITE: 6,
    LSTAT: 7,
    FSTAT: 8,
    SETSTAT: 9,
    FSETSTAT: 10,
    OPENDIR: 11,
    READDIR: 12,
    REMOVE: 13,
    MKDIR: 14,
    RMDIR: 15,
    REALPATH: 16,
    STAT: 17,
    RENAME: 18,
    READLINK: 19,
    SYMLINK: 20,
    EXTENDED: 200
  };
  var RESPONSE = {
    VERSION: 2,
    STATUS: 101,
    HANDLE: 102,
    DATA: 103,
    NAME: 104,
    ATTRS: 105,
    EXTENDED: 201
  };
  var OPEN_MODE = {
    READ: 1,
    WRITE: 2,
    APPEND: 4,
    CREAT: 8,
    TRUNC: 16,
    EXCL: 32
  };
  var PKT_RW_OVERHEAD = 2 * 1024;
  var MAX_REQID = 2 ** 32 - 1;
  var CLIENT_VERSION_BUFFER = Buffer.from([
    0,
    0,
    0,
    5,
    REQUEST.INIT,
    0,
    0,
    0,
    3
  ]);
  var SERVER_VERSION_BUFFER = Buffer.from([
    0,
    0,
    0,
    5,
    RESPONSE.VERSION,
    0,
    0,
    0,
    3
  ]);
  var RE_OPENSSH = /^SSH-2.0-(?:OpenSSH|dropbear)/;
  var OPENSSH_MAX_PKT_LEN = 256 * 1024;
  var bufferParser = makeBufferParser();
  var fakeStderr = {
    readable: false,
    writable: false,
    push: (data) => {},
    once: () => {},
    on: () => {},
    emit: () => {},
    end: () => {}
  };
  function noop() {}
  var checkDead = (sftp, cb) => {
    if (sftp.incoming.state === "open" && sftp.outgoing.state === "open")
      return true;
    const err = new Error("Not connected");
    if (typeof cb === "function") {
      process.nextTick(cb, err);
      return false;
    }
    throw err;
  };

  class SFTP extends EventEmitter {
    constructor(client, chanInfo, cfg) {
      super();
      if (typeof cfg !== "object" || !cfg)
        cfg = {};
      const remoteIdentRaw = client._protocol._remoteIdentRaw;
      this.server = !!cfg.server;
      this._debug = typeof cfg.debug === "function" ? cfg.debug : undefined;
      this._isOpenSSH = remoteIdentRaw && RE_OPENSSH.test(remoteIdentRaw);
      this._version = -1;
      this._extensions = {};
      this._biOpt = cfg.biOpt;
      this._pktLenBytes = 0;
      this._pktLen = 0;
      this._pktPos = 0;
      this._pktType = 0;
      this._pktData = undefined;
      this._writeReqid = -1;
      this._requests = {};
      this._maxInPktLen = OPENSSH_MAX_PKT_LEN;
      this._maxOutPktLen = 34000;
      this._maxReadLen = (this._isOpenSSH ? OPENSSH_MAX_PKT_LEN : 34000) - PKT_RW_OVERHEAD;
      this._maxWriteLen = (this._isOpenSSH ? OPENSSH_MAX_PKT_LEN : 34000) - PKT_RW_OVERHEAD;
      this.maxOpenHandles = undefined;
      this._client = client;
      this._protocol = client._protocol;
      this._callbacks = [];
      this._hasX11 = false;
      this._exit = {
        code: undefined,
        signal: undefined,
        dump: undefined,
        desc: undefined
      };
      this._waitWindow = false;
      this._chunkcb = undefined;
      this._buffer = [];
      this.type = chanInfo.type;
      this.subtype = undefined;
      this.incoming = chanInfo.incoming;
      this.outgoing = chanInfo.outgoing;
      this.stderr = fakeStderr;
      this.readable = true;
    }
    push(data) {
      if (data === null) {
        cleanupRequests(this);
        if (!this.readable)
          return;
        this.readable = false;
        this.emit("end");
        return;
      }
      let p = 0;
      while (p < data.length) {
        if (this._pktLenBytes < 4) {
          let nb = Math.min(4 - this._pktLenBytes, data.length - p);
          this._pktLenBytes += nb;
          while (nb--)
            this._pktLen = (this._pktLen << 8) + data[p++];
          if (this._pktLenBytes < 4)
            return;
          if (this._pktLen === 0)
            return doFatalSFTPError(this, "Invalid packet length");
          if (this._pktLen > this._maxInPktLen) {
            const max = this._maxInPktLen;
            return doFatalSFTPError(this, `Packet length ${this._pktLen} exceeds max length of ${max}`);
          }
          if (p >= data.length)
            return;
        }
        if (this._pktPos < this._pktLen) {
          const nb = Math.min(this._pktLen - this._pktPos, data.length - p);
          if (p !== 0 || nb !== data.length) {
            if (nb === this._pktLen) {
              this._pkt = new FastBuffer(data.buffer, data.byteOffset + p, nb);
            } else {
              if (!this._pkt)
                this._pkt = Buffer.allocUnsafe(this._pktLen);
              this._pkt.set(new Uint8Array(data.buffer, data.byteOffset + p, nb), this._pktPos);
            }
          } else if (nb === this._pktLen) {
            this._pkt = data;
          } else {
            if (!this._pkt)
              this._pkt = Buffer.allocUnsafe(this._pktLen);
            this._pkt.set(data, this._pktPos);
          }
          p += nb;
          this._pktPos += nb;
          if (this._pktPos < this._pktLen)
            return;
        }
        const type = this._pkt[0];
        const payload = this._pkt;
        this._pktLen = 0;
        this._pktLenBytes = 0;
        this._pkt = undefined;
        this._pktPos = 0;
        const handler = this.server ? SERVER_HANDLERS[type] : CLIENT_HANDLERS[type];
        if (!handler)
          return doFatalSFTPError(this, `Unknown packet type ${type}`);
        if (this._version === -1) {
          if (this.server) {
            if (type !== REQUEST.INIT)
              return doFatalSFTPError(this, `Expected INIT packet, got ${type}`);
          } else if (type !== RESPONSE.VERSION) {
            return doFatalSFTPError(this, `Expected VERSION packet, got ${type}`);
          }
        }
        if (handler(this, payload) === false)
          return;
      }
    }
    end() {
      this.destroy();
    }
    destroy() {
      if (this.outgoing.state === "open" || this.outgoing.state === "eof") {
        if (this.server && this.outgoing.state === "open") {
          this._protocol.exitStatus(this.outgoing.id, 0);
          this._protocol.channelEOF(this.outgoing.id);
        }
        this.outgoing.state = "closing";
        this._protocol.channelClose(this.outgoing.id);
      }
    }
    _init() {
      this._init = noop;
      if (!this.server)
        sendOrBuffer(this, CLIENT_VERSION_BUFFER);
    }
    createReadStream(path, options) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this))
        return;
      return new ReadStream(this, path, options);
    }
    createWriteStream(path, options) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this))
        throw new Error("Not connected");
      return new WriteStream(this, path, options);
    }
    open(path, flags_, attrs, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (typeof attrs === "function") {
        cb = attrs;
        attrs = undefined;
      }
      const flags = typeof flags_ === "number" ? flags_ : stringToFlags(flags_);
      if (flags === null)
        throw new Error(`Unknown flags string: ${flags_}`);
      let attrsFlags = 0;
      let attrsLen = 0;
      if (typeof attrs === "string" || typeof attrs === "number")
        attrs = { mode: attrs };
      if (typeof attrs === "object" && attrs !== null) {
        attrs = attrsToBytes(attrs);
        attrsFlags = attrs.flags;
        attrsLen = attrs.nb;
      }
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen + 4 + 4 + attrsLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.OPEN;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      writeUInt32BE(buf, flags, p += pathLen);
      writeUInt32BE(buf, attrsFlags, p += 4);
      if (attrsLen) {
        p += 4;
        if (attrsLen === ATTRS_BUF.length)
          buf.set(ATTRS_BUF, p);
        else
          bufferCopy(ATTRS_BUF, buf, 0, attrsLen, p);
        p += attrsLen;
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} OPEN`);
    }
    close(handle, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      if (!checkDead(this, cb))
        return;
      const handleLen = handle.length;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.CLOSE;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, handleLen, p);
      buf.set(handle, p += 4);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} CLOSE`);
    }
    read(handle, buf, off, len, position, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      if (!Buffer.isBuffer(buf))
        throw new Error("buffer is not a Buffer");
      if (off >= buf.length)
        throw new Error("offset is out of bounds");
      if (off + len > buf.length)
        throw new Error("length extends beyond buffer");
      if (position === null)
        throw new Error("null position currently unsupported");
      read_(this, handle, buf, off, len, position, cb);
    }
    readData(handle, buf, off, len, position, cb) {
      this.read(handle, buf, off, len, position, cb);
    }
    write(handle, buf, off, len, position, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      if (!Buffer.isBuffer(buf))
        throw new Error("buffer is not a Buffer");
      if (off > buf.length)
        throw new Error("offset is out of bounds");
      if (off + len > buf.length)
        throw new Error("length extends beyond buffer");
      if (position === null)
        throw new Error("null position currently unsupported");
      if (!checkDead(this, cb))
        return;
      if (!len) {
        cb && process.nextTick(cb, undefined, 0);
        return;
      }
      const maxDataLen = this._maxWriteLen;
      const overflow = Math.max(len - maxDataLen, 0);
      const origPosition = position;
      if (overflow)
        len = maxDataLen;
      const handleLen = handle.length;
      let p = 9;
      const out = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen + 8 + 4 + len);
      writeUInt32BE(out, out.length - 4, 0);
      out[4] = REQUEST.WRITE;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(out, reqid, 5);
      writeUInt32BE(out, handleLen, p);
      out.set(handle, p += 4);
      p += handleLen;
      for (let i = 7;i >= 0; --i) {
        out[p + i] = position & 255;
        position /= 256;
      }
      writeUInt32BE(out, len, p += 8);
      bufferCopy(buf, out, off, off + len, p += 4);
      this._requests[reqid] = {
        cb: (err) => {
          if (err) {
            if (typeof cb === "function")
              cb(err);
          } else if (overflow) {
            this.write(handle, buf, off + len, overflow, origPosition + len, cb);
          } else if (typeof cb === "function") {
            cb(undefined, off + len);
          }
        }
      };
      const isSent = sendOrBuffer(this, out);
      if (this._debug) {
        const how = isSent ? "Sent" : "Buffered";
        this._debug(`SFTP: Outbound: ${how} WRITE (id:${reqid})`);
      }
    }
    writeData(handle, buf, off, len, position, cb) {
      this.write(handle, buf, off, len, position, cb);
    }
    fastGet(remotePath, localPath, opts, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      fastXfer(this, fs, remotePath, localPath, opts, cb);
    }
    fastPut(localPath, remotePath, opts, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      fastXfer(fs, this, localPath, remotePath, opts, cb);
    }
    readFile(path, options, callback_) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      let callback;
      if (typeof callback_ === "function") {
        callback = callback_;
      } else if (typeof options === "function") {
        callback = options;
        options = undefined;
      }
      if (typeof options === "string")
        options = { encoding: options, flag: "r" };
      else if (!options)
        options = { encoding: null, flag: "r" };
      else if (typeof options !== "object")
        throw new TypeError("Bad arguments");
      const encoding = options.encoding;
      if (encoding && !Buffer.isEncoding(encoding))
        throw new Error(`Unknown encoding: ${encoding}`);
      let size;
      let buffer;
      let buffers;
      let pos = 0;
      let handle;
      let bytesRead = 0;
      const flag = options.flag || "r";
      const read = () => {
        if (size === 0) {
          buffer = Buffer.allocUnsafe(8192);
          this.read(handle, buffer, 0, 8192, bytesRead, afterRead);
        } else {
          this.read(handle, buffer, pos, size - pos, bytesRead, afterRead);
        }
      };
      const afterRead = (er, nbytes) => {
        let eof;
        if (er) {
          eof = er.code === STATUS_CODE.EOF;
          if (!eof) {
            return this.close(handle, () => {
              return callback && callback(er);
            });
          }
        } else {
          eof = false;
        }
        if (eof || size === 0 && nbytes === 0)
          return close();
        bytesRead += nbytes;
        pos += nbytes;
        if (size !== 0) {
          if (pos === size)
            close();
          else
            read();
        } else {
          buffers.push(bufferSlice(buffer, 0, nbytes));
          read();
        }
      };
      afterRead._wantEOFError = true;
      const close = () => {
        this.close(handle, (er) => {
          if (size === 0) {
            buffer = Buffer.concat(buffers, pos);
          } else if (pos < size) {
            buffer = bufferSlice(buffer, 0, pos);
          }
          if (encoding)
            buffer = buffer.toString(encoding);
          return callback && callback(er, buffer);
        });
      };
      this.open(path, flag, 438, (er, handle_) => {
        if (er)
          return callback && callback(er);
        handle = handle_;
        const tryStat = (er, st) => {
          if (er) {
            this.stat(path, (er_, st_) => {
              if (er_) {
                return this.close(handle, () => {
                  callback && callback(er);
                });
              }
              tryStat(null, st_);
            });
            return;
          }
          size = st.size || 0;
          if (size === 0) {
            buffers = [];
            return read();
          }
          buffer = Buffer.allocUnsafe(size);
          read();
        };
        this.fstat(handle, tryStat);
      });
    }
    writeFile(path, data, options, callback_) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      let callback;
      if (typeof callback_ === "function") {
        callback = callback_;
      } else if (typeof options === "function") {
        callback = options;
        options = undefined;
      }
      if (typeof options === "string")
        options = { encoding: options, mode: 438, flag: "w" };
      else if (!options)
        options = { encoding: "utf8", mode: 438, flag: "w" };
      else if (typeof options !== "object")
        throw new TypeError("Bad arguments");
      if (options.encoding && !Buffer.isEncoding(options.encoding))
        throw new Error(`Unknown encoding: ${options.encoding}`);
      const flag = options.flag || "w";
      this.open(path, flag, options.mode, (openErr, handle) => {
        if (openErr) {
          callback && callback(openErr);
        } else {
          const buffer = Buffer.isBuffer(data) ? data : Buffer.from("" + data, options.encoding || "utf8");
          const position = /a/.test(flag) ? null : 0;
          if (position === null) {
            const tryStat = (er, st) => {
              if (er) {
                this.stat(path, (er_, st_) => {
                  if (er_) {
                    return this.close(handle, () => {
                      callback && callback(er);
                    });
                  }
                  tryStat(null, st_);
                });
                return;
              }
              writeAll(this, handle, buffer, 0, buffer.length, st.size, callback);
            };
            this.fstat(handle, tryStat);
            return;
          }
          writeAll(this, handle, buffer, 0, buffer.length, position, callback);
        }
      });
    }
    appendFile(path, data, options, callback_) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      let callback;
      if (typeof callback_ === "function") {
        callback = callback_;
      } else if (typeof options === "function") {
        callback = options;
        options = undefined;
      }
      if (typeof options === "string")
        options = { encoding: options, mode: 438, flag: "a" };
      else if (!options)
        options = { encoding: "utf8", mode: 438, flag: "a" };
      else if (typeof options !== "object")
        throw new TypeError("Bad arguments");
      if (!options.flag)
        options = Object.assign({ flag: "a" }, options);
      this.writeFile(path, data, options, callback);
    }
    exists(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      this.stat(path, (err) => {
        if (typeof cb === "function")
          cb(err ? false : true);
      });
    }
    unlink(filename, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const fnameLen = Buffer.byteLength(filename);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + fnameLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.REMOVE;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, fnameLen, p);
      buf.utf8Write(filename, p += 4, fnameLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} REMOVE`);
    }
    rename(oldPath, newPath, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const oldLen = Buffer.byteLength(oldPath);
      const newLen = Buffer.byteLength(newPath);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + oldLen + 4 + newLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.RENAME;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, oldLen, p);
      buf.utf8Write(oldPath, p += 4, oldLen);
      writeUInt32BE(buf, newLen, p += oldLen);
      buf.utf8Write(newPath, p += 4, newLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} RENAME`);
    }
    mkdir(path, attrs, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      let flags = 0;
      let attrsLen = 0;
      if (typeof attrs === "function") {
        cb = attrs;
        attrs = undefined;
      }
      if (typeof attrs === "object" && attrs !== null) {
        attrs = attrsToBytes(attrs);
        flags = attrs.flags;
        attrsLen = attrs.nb;
      }
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen + 4 + attrsLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.MKDIR;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      writeUInt32BE(buf, flags, p += pathLen);
      if (attrsLen) {
        p += 4;
        if (attrsLen === ATTRS_BUF.length)
          buf.set(ATTRS_BUF, p);
        else
          bufferCopy(ATTRS_BUF, buf, 0, attrsLen, p);
        p += attrsLen;
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} MKDIR`);
    }
    rmdir(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.RMDIR;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} RMDIR`);
    }
    readdir(where, opts, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (typeof opts === "function") {
        cb = opts;
        opts = {};
      }
      if (typeof opts !== "object" || opts === null)
        opts = {};
      const doFilter = opts && opts.full ? false : true;
      if (!Buffer.isBuffer(where) && typeof where !== "string")
        throw new Error("missing directory handle or path");
      if (typeof where === "string") {
        const entries = [];
        let e = 0;
        const reread = (err, handle) => {
          if (err)
            return cb(err);
          this.readdir(handle, opts, (err, list) => {
            const eof = err && err.code === STATUS_CODE.EOF;
            if (err && !eof)
              return this.close(handle, () => cb(err));
            if (eof) {
              return this.close(handle, (err) => {
                if (err)
                  return cb(err);
                cb(undefined, entries);
              });
            }
            for (let i = 0;i < list.length; ++i, ++e)
              entries[e] = list[i];
            reread(undefined, handle);
          });
        };
        return this.opendir(where, reread);
      }
      if (!checkDead(this, cb))
        return;
      const handleLen = where.length;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.READDIR;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, handleLen, p);
      buf.set(where, p += 4);
      this._requests[reqid] = {
        cb: doFilter ? (err, list) => {
          if (typeof cb !== "function")
            return;
          if (err)
            return cb(err);
          for (let i = list.length - 1;i >= 0; --i) {
            if (list[i].filename === "." || list[i].filename === "..")
              list.splice(i, 1);
          }
          cb(undefined, list);
        } : cb
      };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} READDIR`);
    }
    fstat(handle, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      if (!checkDead(this, cb))
        return;
      const handleLen = handle.length;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.FSTAT;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, handleLen, p);
      buf.set(handle, p += 4);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} FSTAT`);
    }
    stat(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.STAT;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} STAT`);
    }
    lstat(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.LSTAT;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} LSTAT`);
    }
    opendir(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.OPENDIR;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} OPENDIR`);
    }
    setstat(path, attrs, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      let flags = 0;
      let attrsLen = 0;
      if (typeof attrs === "object" && attrs !== null) {
        attrs = attrsToBytes(attrs);
        flags = attrs.flags;
        attrsLen = attrs.nb;
      } else if (typeof attrs === "function") {
        cb = attrs;
      }
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen + 4 + attrsLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.SETSTAT;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      writeUInt32BE(buf, flags, p += pathLen);
      if (attrsLen) {
        p += 4;
        if (attrsLen === ATTRS_BUF.length)
          buf.set(ATTRS_BUF, p);
        else
          bufferCopy(ATTRS_BUF, buf, 0, attrsLen, p);
        p += attrsLen;
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} SETSTAT`);
    }
    fsetstat(handle, attrs, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      let flags = 0;
      let attrsLen = 0;
      if (typeof attrs === "object" && attrs !== null) {
        attrs = attrsToBytes(attrs);
        flags = attrs.flags;
        attrsLen = attrs.nb;
      } else if (typeof attrs === "function") {
        cb = attrs;
      }
      if (!checkDead(this, cb))
        return;
      const handleLen = handle.length;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen + 4 + attrsLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.FSETSTAT;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, handleLen, p);
      buf.set(handle, p += 4);
      writeUInt32BE(buf, flags, p += handleLen);
      if (attrsLen) {
        p += 4;
        if (attrsLen === ATTRS_BUF.length)
          buf.set(ATTRS_BUF, p);
        else
          bufferCopy(ATTRS_BUF, buf, 0, attrsLen, p);
        p += attrsLen;
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} FSETSTAT`);
    }
    futimes(handle, atime, mtime, cb) {
      return this.fsetstat(handle, {
        atime: toUnixTimestamp(atime),
        mtime: toUnixTimestamp(mtime)
      }, cb);
    }
    utimes(path, atime, mtime, cb) {
      return this.setstat(path, {
        atime: toUnixTimestamp(atime),
        mtime: toUnixTimestamp(mtime)
      }, cb);
    }
    fchown(handle, uid, gid, cb) {
      return this.fsetstat(handle, {
        uid,
        gid
      }, cb);
    }
    chown(path, uid, gid, cb) {
      return this.setstat(path, {
        uid,
        gid
      }, cb);
    }
    fchmod(handle, mode, cb) {
      return this.fsetstat(handle, {
        mode
      }, cb);
    }
    chmod(path, mode, cb) {
      return this.setstat(path, {
        mode
      }, cb);
    }
    readlink(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.READLINK;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = {
        cb: (err, names) => {
          if (typeof cb !== "function")
            return;
          if (err)
            return cb(err);
          if (!names || !names.length)
            return cb(new Error("Response missing link info"));
          cb(undefined, names[0].filename);
        }
      };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} READLINK`);
    }
    symlink(targetPath, linkPath, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const linkLen = Buffer.byteLength(linkPath);
      const targetLen = Buffer.byteLength(targetPath);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + linkLen + 4 + targetLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.SYMLINK;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      if (this._isOpenSSH) {
        writeUInt32BE(buf, targetLen, p);
        buf.utf8Write(targetPath, p += 4, targetLen);
        writeUInt32BE(buf, linkLen, p += targetLen);
        buf.utf8Write(linkPath, p += 4, linkLen);
      } else {
        writeUInt32BE(buf, linkLen, p);
        buf.utf8Write(linkPath, p += 4, linkLen);
        writeUInt32BE(buf, targetLen, p += linkLen);
        buf.utf8Write(targetPath, p += 4, targetLen);
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} SYMLINK`);
    }
    realpath(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.REALPATH;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, pathLen, p);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = {
        cb: (err, names) => {
          if (typeof cb !== "function")
            return;
          if (err)
            return cb(err);
          if (!names || !names.length)
            return cb(new Error("Response missing path info"));
          cb(undefined, names[0].filename);
        }
      };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} REALPATH`);
    }
    ext_openssh_rename(oldPath, newPath, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["posix-rename@openssh.com"];
      if (!ext || ext !== "1")
        throw new Error("Server does not support this extended request");
      if (!checkDead(this, cb))
        return;
      const oldLen = Buffer.byteLength(oldPath);
      const newLen = Buffer.byteLength(newPath);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 24 + 4 + oldLen + 4 + newLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 24, p);
      buf.utf8Write("posix-rename@openssh.com", p += 4, 24);
      writeUInt32BE(buf, oldLen, p += 24);
      buf.utf8Write(oldPath, p += 4, oldLen);
      writeUInt32BE(buf, newLen, p += oldLen);
      buf.utf8Write(newPath, p += 4, newLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const which = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${which} posix-rename@openssh.com`);
      }
    }
    ext_openssh_statvfs(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["statvfs@openssh.com"];
      if (!ext || ext !== "2")
        throw new Error("Server does not support this extended request");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 19 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 19, p);
      buf.utf8Write("statvfs@openssh.com", p += 4, 19);
      writeUInt32BE(buf, pathLen, p += 19);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = { extended: "statvfs@openssh.com", cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const which = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${which} statvfs@openssh.com`);
      }
    }
    ext_openssh_fstatvfs(handle, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["fstatvfs@openssh.com"];
      if (!ext || ext !== "2")
        throw new Error("Server does not support this extended request");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      if (!checkDead(this, cb))
        return;
      const handleLen = handle.length;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 20 + 4 + handleLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 20, p);
      buf.utf8Write("fstatvfs@openssh.com", p += 4, 20);
      writeUInt32BE(buf, handleLen, p += 20);
      buf.set(handle, p += 4);
      this._requests[reqid] = { extended: "fstatvfs@openssh.com", cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const which = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${which} fstatvfs@openssh.com`);
      }
    }
    ext_openssh_hardlink(oldPath, newPath, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["hardlink@openssh.com"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      if (!checkDead(this, cb))
        return;
      const oldLen = Buffer.byteLength(oldPath);
      const newLen = Buffer.byteLength(newPath);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 20 + 4 + oldLen + 4 + newLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 20, p);
      buf.utf8Write("hardlink@openssh.com", p += 4, 20);
      writeUInt32BE(buf, oldLen, p += 20);
      buf.utf8Write(oldPath, p += 4, oldLen);
      writeUInt32BE(buf, newLen, p += oldLen);
      buf.utf8Write(newPath, p += 4, newLen);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const which = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${which} hardlink@openssh.com`);
      }
    }
    ext_openssh_fsync(handle, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["fsync@openssh.com"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      if (!checkDead(this, cb))
        return;
      const handleLen = handle.length;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 17 + 4 + handleLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 17, p);
      buf.utf8Write("fsync@openssh.com", p += 4, 17);
      writeUInt32BE(buf, handleLen, p += 17);
      buf.set(handle, p += 4);
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} fsync@openssh.com`);
    }
    ext_openssh_lsetstat(path, attrs, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["lsetstat@openssh.com"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      let flags = 0;
      let attrsLen = 0;
      if (typeof attrs === "object" && attrs !== null) {
        attrs = attrsToBytes(attrs);
        flags = attrs.flags;
        attrsLen = attrs.nb;
      } else if (typeof attrs === "function") {
        cb = attrs;
      }
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 20 + 4 + pathLen + 4 + attrsLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 20, p);
      buf.utf8Write("lsetstat@openssh.com", p += 4, 20);
      writeUInt32BE(buf, pathLen, p += 20);
      buf.utf8Write(path, p += 4, pathLen);
      writeUInt32BE(buf, flags, p += pathLen);
      if (attrsLen) {
        p += 4;
        if (attrsLen === ATTRS_BUF.length)
          buf.set(ATTRS_BUF, p);
        else
          bufferCopy(ATTRS_BUF, buf, 0, attrsLen, p);
        p += attrsLen;
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const status = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${status} lsetstat@openssh.com`);
      }
    }
    ext_openssh_expandPath(path, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["expand-path@openssh.com"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      if (!checkDead(this, cb))
        return;
      const pathLen = Buffer.byteLength(path);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 23 + 4 + pathLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = REQUEST.EXTENDED;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, 23, p);
      buf.utf8Write("expand-path@openssh.com", p += 4, 23);
      writeUInt32BE(buf, pathLen, p += 20);
      buf.utf8Write(path, p += 4, pathLen);
      this._requests[reqid] = {
        cb: (err, names) => {
          if (typeof cb !== "function")
            return;
          if (err)
            return cb(err);
          if (!names || !names.length)
            return cb(new Error("Response missing expanded path"));
          cb(undefined, names[0].filename);
        }
      };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const status = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${status} expand-path@openssh.com`);
      }
    }
    ext_copy_data(srcHandle, srcOffset, len, dstHandle, dstOffset, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["copy-data"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      if (!Buffer.isBuffer(srcHandle))
        throw new Error("Source handle is not a Buffer");
      if (!Buffer.isBuffer(dstHandle))
        throw new Error("Destination handle is not a Buffer");
      if (!checkDead(this, cb))
        return;
      let p = 0;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 9 + 4 + srcHandle.length + 8 + 8 + 4 + dstHandle.length + 8);
      writeUInt32BE(buf, buf.length - 4, p);
      p += 4;
      buf[p] = REQUEST.EXTENDED;
      ++p;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, p);
      p += 4;
      writeUInt32BE(buf, 9, p);
      p += 4;
      buf.utf8Write("copy-data", p, 9);
      p += 9;
      writeUInt32BE(buf, srcHandle.length, p);
      p += 4;
      buf.set(srcHandle, p);
      p += srcHandle.length;
      for (let i = 7;i >= 0; --i) {
        buf[p + i] = srcOffset & 255;
        srcOffset /= 256;
      }
      p += 8;
      for (let i = 7;i >= 0; --i) {
        buf[p + i] = len & 255;
        len /= 256;
      }
      p += 8;
      writeUInt32BE(buf, dstHandle.length, p);
      p += 4;
      buf.set(dstHandle, p);
      p += dstHandle.length;
      for (let i = 7;i >= 0; --i) {
        buf[p + i] = dstOffset & 255;
        dstOffset /= 256;
      }
      this._requests[reqid] = { cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const status = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${status} copy-data`);
      }
    }
    ext_home_dir(username, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["home-directory"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      if (typeof username !== "string")
        throw new TypeError("username is not a string");
      if (!checkDead(this, cb))
        return;
      let p = 0;
      const usernameLen = Buffer.byteLength(username);
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 14 + 4 + usernameLen);
      writeUInt32BE(buf, buf.length - 4, p);
      p += 4;
      buf[p] = REQUEST.EXTENDED;
      ++p;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, p);
      p += 4;
      writeUInt32BE(buf, 14, p);
      p += 4;
      buf.utf8Write("home-directory", p, 14);
      p += 14;
      writeUInt32BE(buf, usernameLen, p);
      p += 4;
      buf.utf8Write(username, p, usernameLen);
      p += usernameLen;
      this._requests[reqid] = {
        cb: (err, names) => {
          if (typeof cb !== "function")
            return;
          if (err)
            return cb(err);
          if (!names || !names.length)
            return cb(new Error("Response missing home directory"));
          cb(undefined, names[0].filename);
        }
      };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const status = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${status} home-directory`);
      }
    }
    ext_users_groups(uids, gids, cb) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      const ext = this._extensions["users-groups-by-id@openssh.com"];
      if (ext !== "1")
        throw new Error("Server does not support this extended request");
      if (!Array.isArray(uids))
        throw new TypeError("uids is not an array");
      for (const val of uids) {
        if (!Number.isInteger(val) || val < 0 || val > 2 ** 32 - 1)
          throw new Error("uid values must all be 32-bit unsigned integers");
      }
      if (!Array.isArray(gids))
        throw new TypeError("gids is not an array");
      for (const val of gids) {
        if (!Number.isInteger(val) || val < 0 || val > 2 ** 32 - 1)
          throw new Error("gid values must all be 32-bit unsigned integers");
      }
      if (!checkDead(this, cb))
        return;
      let p = 0;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 30 + 4 + 4 * uids.length + 4 + 4 * gids.length);
      writeUInt32BE(buf, buf.length - 4, p);
      p += 4;
      buf[p] = REQUEST.EXTENDED;
      ++p;
      const reqid = this._writeReqid = this._writeReqid + 1 & MAX_REQID;
      writeUInt32BE(buf, reqid, p);
      p += 4;
      writeUInt32BE(buf, 30, p);
      p += 4;
      buf.utf8Write("users-groups-by-id@openssh.com", p, 30);
      p += 30;
      writeUInt32BE(buf, 4 * uids.length, p);
      p += 4;
      for (const val of uids) {
        writeUInt32BE(buf, val, p);
        p += 4;
      }
      writeUInt32BE(buf, 4 * gids.length, p);
      p += 4;
      for (const val of gids) {
        writeUInt32BE(buf, val, p);
        p += 4;
      }
      this._requests[reqid] = { extended: "users-groups-by-id@openssh.com", cb };
      const isBuffered = sendOrBuffer(this, buf);
      if (this._debug) {
        const status = isBuffered ? "Buffered" : "Sending";
        this._debug(`SFTP: Outbound: ${status} users-groups-by-id@openssh.com`);
      }
    }
    handle(reqid, handle) {
      if (!this.server)
        throw new Error("Server-only method called in client mode");
      if (!Buffer.isBuffer(handle))
        throw new Error("handle is not a Buffer");
      const handleLen = handle.length;
      if (handleLen > 256)
        throw new Error("handle too large (> 256 bytes)");
      if (!checkDead(this))
        return;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = RESPONSE.HANDLE;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, handleLen, p);
      if (handleLen)
        buf.set(handle, p += 4);
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} HANDLE`);
    }
    status(reqid, code, message) {
      if (!this.server)
        throw new Error("Server-only method called in client mode");
      if (!VALID_STATUS_CODES.has(code))
        throw new Error(`Bad status code: ${code}`);
      if (!checkDead(this))
        return;
      message || (message = "");
      const msgLen = Buffer.byteLength(message);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 4 + msgLen + 4);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = RESPONSE.STATUS;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, code, p);
      writeUInt32BE(buf, msgLen, p += 4);
      p += 4;
      if (msgLen) {
        buf.utf8Write(message, p, msgLen);
        p += msgLen;
      }
      writeUInt32BE(buf, 0, p);
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} STATUS`);
    }
    data(reqid, data, encoding) {
      if (!this.server)
        throw new Error("Server-only method called in client mode");
      const isBuffer = Buffer.isBuffer(data);
      if (!isBuffer && typeof data !== "string")
        throw new Error("data is not a Buffer or string");
      if (!checkDead(this))
        return;
      let isUTF8;
      if (!isBuffer && !encoding) {
        encoding = undefined;
        isUTF8 = true;
      }
      const dataLen = isBuffer ? data.length : Buffer.byteLength(data, encoding);
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + dataLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = RESPONSE.DATA;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, dataLen, p);
      if (dataLen) {
        if (isBuffer)
          buf.set(data, p += 4);
        else if (isUTF8)
          buf.utf8Write(data, p += 4, dataLen);
        else
          buf.write(data, p += 4, dataLen, encoding);
      }
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} DATA`);
    }
    name(reqid, names) {
      if (!this.server)
        throw new Error("Server-only method called in client mode");
      if (!Array.isArray(names)) {
        if (typeof names !== "object" || names === null)
          throw new Error("names is not an object or array");
        names = [names];
      }
      if (!checkDead(this))
        return;
      const count = names.length;
      let namesLen = 0;
      let nameAttrs;
      const attrs = [];
      for (let i = 0;i < count; ++i) {
        const name = names[i];
        const filename = !name || !name.filename || typeof name.filename !== "string" ? "" : name.filename;
        namesLen += 4 + Buffer.byteLength(filename);
        const longname = !name || !name.longname || typeof name.longname !== "string" ? "" : name.longname;
        namesLen += 4 + Buffer.byteLength(longname);
        if (typeof name.attrs === "object" && name.attrs !== null) {
          nameAttrs = attrsToBytes(name.attrs);
          namesLen += 4 + nameAttrs.nb;
          if (nameAttrs.nb) {
            let bytes;
            if (nameAttrs.nb === ATTRS_BUF.length) {
              bytes = new Uint8Array(ATTRS_BUF);
            } else {
              bytes = new Uint8Array(nameAttrs.nb);
              bufferCopy(ATTRS_BUF, bytes, 0, nameAttrs.nb, 0);
            }
            nameAttrs.bytes = bytes;
          }
          attrs.push(nameAttrs);
        } else {
          namesLen += 4;
          attrs.push(null);
        }
      }
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + namesLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = RESPONSE.NAME;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, count, p);
      p += 4;
      for (let i = 0;i < count; ++i) {
        const name = names[i];
        {
          const filename = !name || !name.filename || typeof name.filename !== "string" ? "" : name.filename;
          const len = Buffer.byteLength(filename);
          writeUInt32BE(buf, len, p);
          p += 4;
          if (len) {
            buf.utf8Write(filename, p, len);
            p += len;
          }
        }
        {
          const longname = !name || !name.longname || typeof name.longname !== "string" ? "" : name.longname;
          const len = Buffer.byteLength(longname);
          writeUInt32BE(buf, len, p);
          p += 4;
          if (len) {
            buf.utf8Write(longname, p, len);
            p += len;
          }
        }
        const attr = attrs[i];
        if (attr) {
          writeUInt32BE(buf, attr.flags, p);
          p += 4;
          if (attr.flags && attr.bytes) {
            buf.set(attr.bytes, p);
            p += attr.nb;
          }
        } else {
          writeUInt32BE(buf, 0, p);
          p += 4;
        }
      }
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} NAME`);
    }
    attrs(reqid, attrs) {
      if (!this.server)
        throw new Error("Server-only method called in client mode");
      if (typeof attrs !== "object" || attrs === null)
        throw new Error("attrs is not an object");
      if (!checkDead(this))
        return;
      attrs = attrsToBytes(attrs);
      const flags = attrs.flags;
      const attrsLen = attrs.nb;
      let p = 9;
      const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + attrsLen);
      writeUInt32BE(buf, buf.length - 4, 0);
      buf[4] = RESPONSE.ATTRS;
      writeUInt32BE(buf, reqid, 5);
      writeUInt32BE(buf, flags, p);
      if (attrsLen) {
        p += 4;
        if (attrsLen === ATTRS_BUF.length)
          buf.set(ATTRS_BUF, p);
        else
          bufferCopy(ATTRS_BUF, buf, 0, attrsLen, p);
        p += attrsLen;
      }
      const isBuffered = sendOrBuffer(this, buf);
      this._debug && this._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} ATTRS`);
    }
  }
  function tryCreateBuffer(size) {
    try {
      return Buffer.allocUnsafe(size);
    } catch (ex) {
      return ex;
    }
  }
  function read_(self2, handle, buf, off, len, position, cb, req_) {
    if (!checkDead(self2, cb))
      return;
    const maxDataLen = self2._maxReadLen;
    const overflow = Math.max(len - maxDataLen, 0);
    if (overflow)
      len = maxDataLen;
    const handleLen = handle.length;
    let p = 9;
    let pos = position;
    const out = Buffer.allocUnsafe(4 + 1 + 4 + 4 + handleLen + 8 + 4);
    writeUInt32BE(out, out.length - 4, 0);
    out[4] = REQUEST.READ;
    const reqid = self2._writeReqid = self2._writeReqid + 1 & MAX_REQID;
    writeUInt32BE(out, reqid, 5);
    writeUInt32BE(out, handleLen, p);
    out.set(handle, p += 4);
    p += handleLen;
    for (let i = 7;i >= 0; --i) {
      out[p + i] = pos & 255;
      pos /= 256;
    }
    writeUInt32BE(out, len, p += 8);
    if (typeof cb !== "function")
      cb = noop;
    const req = req_ || {
      nb: 0,
      position,
      origPosition: position,
      off,
      origOff: off,
      len: undefined,
      overflow: undefined,
      cb: (err, data, nb) => {
        const len = req.len;
        const overflow = req.overflow;
        if (err) {
          if (cb._wantEOFError || err.code !== STATUS_CODE.EOF)
            return cb(err);
        } else if (nb > len) {
          return cb(new Error("Received more data than requested"));
        } else if (nb === len && overflow) {
          req.nb += nb;
          req.position += nb;
          req.off += nb;
          read_(self2, handle, buf, req.off, overflow, req.position, cb, req);
          return;
        }
        nb = nb || 0;
        if (req.origOff === 0 && buf.length === req.nb)
          data = buf;
        else
          data = bufferSlice(buf, req.origOff, req.origOff + req.nb + nb);
        cb(undefined, req.nb + nb, data, req.origPosition);
      },
      buffer: undefined
    };
    req.len = len;
    req.overflow = overflow;
    req.buffer = bufferSlice(buf, off, off + len);
    self2._requests[reqid] = req;
    const isBuffered = sendOrBuffer(self2, out);
    self2._debug && self2._debug(`SFTP: Outbound: ${isBuffered ? "Buffered" : "Sending"} READ`);
  }
  function fastXfer(src, dst, srcPath, dstPath, opts, cb) {
    let concurrency = 64;
    let chunkSize = 32768;
    let onstep;
    let mode;
    let fileSize;
    if (typeof opts === "function") {
      cb = opts;
    } else if (typeof opts === "object" && opts !== null) {
      if (typeof opts.concurrency === "number" && opts.concurrency > 0 && !isNaN(opts.concurrency)) {
        concurrency = opts.concurrency;
      }
      if (typeof opts.chunkSize === "number" && opts.chunkSize > 0 && !isNaN(opts.chunkSize)) {
        chunkSize = opts.chunkSize;
      }
      if (typeof opts.fileSize === "number" && opts.fileSize > 0 && !isNaN(opts.fileSize)) {
        fileSize = opts.fileSize;
      }
      if (typeof opts.step === "function")
        onstep = opts.step;
      if (typeof opts.mode === "string" || typeof opts.mode === "number")
        mode = modeNum(opts.mode);
    }
    let fsize;
    let pdst = 0;
    let total = 0;
    let hadError = false;
    let srcHandle;
    let dstHandle;
    let readbuf;
    let bufsize = chunkSize * concurrency;
    function onerror(err) {
      if (hadError)
        return;
      hadError = true;
      let left = 0;
      let cbfinal;
      if (srcHandle || dstHandle) {
        cbfinal = () => {
          if (--left === 0)
            cb(err);
        };
        if (srcHandle && (src === fs || src.outgoing.state === "open"))
          ++left;
        if (dstHandle && (dst === fs || dst.outgoing.state === "open"))
          ++left;
        if (srcHandle && (src === fs || src.outgoing.state === "open"))
          src.close(srcHandle, cbfinal);
        if (dstHandle && (dst === fs || dst.outgoing.state === "open"))
          dst.close(dstHandle, cbfinal);
      } else {
        cb(err);
      }
    }
    src.open(srcPath, "r", (err, sourceHandle) => {
      if (err)
        return onerror(err);
      srcHandle = sourceHandle;
      if (fileSize === undefined)
        src.fstat(srcHandle, tryStat);
      else
        tryStat(null, { size: fileSize });
      function tryStat(err, attrs) {
        if (err) {
          if (src !== fs) {
            src.stat(srcPath, (err_, attrs_) => {
              if (err_)
                return onerror(err);
              tryStat(null, attrs_);
            });
            return;
          }
          return onerror(err);
        }
        fsize = attrs.size;
        dst.open(dstPath, "w", (err, destHandle) => {
          if (err)
            return onerror(err);
          dstHandle = destHandle;
          if (fsize <= 0)
            return onerror();
          while (bufsize > fsize) {
            if (concurrency === 1) {
              bufsize = fsize;
              break;
            }
            bufsize -= chunkSize;
            --concurrency;
          }
          readbuf = tryCreateBuffer(bufsize);
          if (readbuf instanceof Error)
            return onerror(readbuf);
          if (mode !== undefined) {
            dst.fchmod(dstHandle, mode, function tryAgain(err) {
              if (err) {
                dst.chmod(dstPath, mode, (err_) => tryAgain());
                return;
              }
              startReads();
            });
          } else {
            startReads();
          }
          function onread(err, nb, data, dstpos, datapos, origChunkLen) {
            if (err)
              return onerror(err);
            datapos = datapos || 0;
            dst.write(dstHandle, readbuf, datapos, nb, dstpos, writeCb);
            function writeCb(err) {
              if (err)
                return onerror(err);
              total += nb;
              onstep && onstep(total, nb, fsize);
              if (nb < origChunkLen)
                return singleRead(datapos, dstpos + nb, origChunkLen - nb);
              if (total === fsize) {
                dst.close(dstHandle, (err) => {
                  dstHandle = undefined;
                  if (err)
                    return onerror(err);
                  src.close(srcHandle, (err) => {
                    srcHandle = undefined;
                    if (err)
                      return onerror(err);
                    cb();
                  });
                });
                return;
              }
              if (pdst >= fsize)
                return;
              const chunk = pdst + chunkSize > fsize ? fsize - pdst : chunkSize;
              singleRead(datapos, pdst, chunk);
              pdst += chunk;
            }
          }
          function makeCb(psrc, pdst, chunk) {
            return (err, nb, data) => {
              onread(err, nb, data, pdst, psrc, chunk);
            };
          }
          function singleRead(psrc, pdst, chunk) {
            src.read(srcHandle, readbuf, psrc, chunk, pdst, makeCb(psrc, pdst, chunk));
          }
          function startReads() {
            let reads = 0;
            let psrc = 0;
            while (pdst < fsize && reads < concurrency) {
              const chunk = pdst + chunkSize > fsize ? fsize - pdst : chunkSize;
              singleRead(psrc, pdst, chunk);
              psrc += chunk;
              pdst += chunk;
              ++reads;
            }
          }
        });
      }
    });
  }
  function writeAll(sftp, handle, buffer, offset, length, position, callback_) {
    const callback = typeof callback_ === "function" ? callback_ : undefined;
    sftp.write(handle, buffer, offset, length, position, (writeErr, written) => {
      if (writeErr) {
        return sftp.close(handle, () => {
          callback && callback(writeErr);
        });
      }
      if (written === length) {
        sftp.close(handle, callback);
      } else {
        offset += written;
        length -= written;
        position += written;
        writeAll(sftp, handle, buffer, offset, length, position, callback);
      }
    });
  }

  class Stats {
    constructor(initial) {
      this.mode = initial && initial.mode;
      this.uid = initial && initial.uid;
      this.gid = initial && initial.gid;
      this.size = initial && initial.size;
      this.atime = initial && initial.atime;
      this.mtime = initial && initial.mtime;
      this.extended = initial && initial.extended;
    }
    isDirectory() {
      return (this.mode & constants.S_IFMT) === constants.S_IFDIR;
    }
    isFile() {
      return (this.mode & constants.S_IFMT) === constants.S_IFREG;
    }
    isBlockDevice() {
      return (this.mode & constants.S_IFMT) === constants.S_IFBLK;
    }
    isCharacterDevice() {
      return (this.mode & constants.S_IFMT) === constants.S_IFCHR;
    }
    isSymbolicLink() {
      return (this.mode & constants.S_IFMT) === constants.S_IFLNK;
    }
    isFIFO() {
      return (this.mode & constants.S_IFMT) === constants.S_IFIFO;
    }
    isSocket() {
      return (this.mode & constants.S_IFMT) === constants.S_IFSOCK;
    }
  }
  function attrsToBytes(attrs) {
    let flags = 0;
    let nb = 0;
    if (typeof attrs === "object" && attrs !== null) {
      if (typeof attrs.size === "number") {
        flags |= ATTR.SIZE;
        const val = attrs.size;
        ATTRS_BUF[nb++] = val / 72057594037927940;
        ATTRS_BUF[nb++] = val / 281474976710656;
        ATTRS_BUF[nb++] = val / 1099511627776;
        ATTRS_BUF[nb++] = val / 4294967296;
        ATTRS_BUF[nb++] = val / 16777216;
        ATTRS_BUF[nb++] = val / 65536;
        ATTRS_BUF[nb++] = val / 256;
        ATTRS_BUF[nb++] = val;
      }
      if (typeof attrs.uid === "number" && typeof attrs.gid === "number") {
        flags |= ATTR.UIDGID;
        const uid = attrs.uid;
        const gid = attrs.gid;
        ATTRS_BUF[nb++] = uid >>> 24;
        ATTRS_BUF[nb++] = uid >>> 16;
        ATTRS_BUF[nb++] = uid >>> 8;
        ATTRS_BUF[nb++] = uid;
        ATTRS_BUF[nb++] = gid >>> 24;
        ATTRS_BUF[nb++] = gid >>> 16;
        ATTRS_BUF[nb++] = gid >>> 8;
        ATTRS_BUF[nb++] = gid;
      }
      if (typeof attrs.mode === "number" || typeof attrs.mode === "string") {
        const mode = modeNum(attrs.mode);
        flags |= ATTR.PERMISSIONS;
        ATTRS_BUF[nb++] = mode >>> 24;
        ATTRS_BUF[nb++] = mode >>> 16;
        ATTRS_BUF[nb++] = mode >>> 8;
        ATTRS_BUF[nb++] = mode;
      }
      if ((typeof attrs.atime === "number" || isDate(attrs.atime)) && (typeof attrs.mtime === "number" || isDate(attrs.mtime))) {
        const atime = toUnixTimestamp(attrs.atime);
        const mtime = toUnixTimestamp(attrs.mtime);
        flags |= ATTR.ACMODTIME;
        ATTRS_BUF[nb++] = atime >>> 24;
        ATTRS_BUF[nb++] = atime >>> 16;
        ATTRS_BUF[nb++] = atime >>> 8;
        ATTRS_BUF[nb++] = atime;
        ATTRS_BUF[nb++] = mtime >>> 24;
        ATTRS_BUF[nb++] = mtime >>> 16;
        ATTRS_BUF[nb++] = mtime >>> 8;
        ATTRS_BUF[nb++] = mtime;
      }
    }
    return { flags, nb };
  }
  function toUnixTimestamp(time) {
    if (typeof time === "number" && time === time)
      return time;
    if (isDate(time))
      return parseInt(time.getTime() / 1000, 10);
    throw new Error(`Cannot parse time: ${time}`);
  }
  function modeNum(mode) {
    if (typeof mode === "number" && mode === mode)
      return mode;
    if (typeof mode === "string")
      return modeNum(parseInt(mode, 8));
    throw new Error(`Cannot parse mode: ${mode}`);
  }
  var stringFlagMap = {
    "r": OPEN_MODE.READ,
    "r+": OPEN_MODE.READ | OPEN_MODE.WRITE,
    "w": OPEN_MODE.TRUNC | OPEN_MODE.CREAT | OPEN_MODE.WRITE,
    "wx": OPEN_MODE.TRUNC | OPEN_MODE.CREAT | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "xw": OPEN_MODE.TRUNC | OPEN_MODE.CREAT | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "w+": OPEN_MODE.TRUNC | OPEN_MODE.CREAT | OPEN_MODE.READ | OPEN_MODE.WRITE,
    "wx+": OPEN_MODE.TRUNC | OPEN_MODE.CREAT | OPEN_MODE.READ | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "xw+": OPEN_MODE.TRUNC | OPEN_MODE.CREAT | OPEN_MODE.READ | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "a": OPEN_MODE.APPEND | OPEN_MODE.CREAT | OPEN_MODE.WRITE,
    "ax": OPEN_MODE.APPEND | OPEN_MODE.CREAT | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "xa": OPEN_MODE.APPEND | OPEN_MODE.CREAT | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "a+": OPEN_MODE.APPEND | OPEN_MODE.CREAT | OPEN_MODE.READ | OPEN_MODE.WRITE,
    "ax+": OPEN_MODE.APPEND | OPEN_MODE.CREAT | OPEN_MODE.READ | OPEN_MODE.WRITE | OPEN_MODE.EXCL,
    "xa+": OPEN_MODE.APPEND | OPEN_MODE.CREAT | OPEN_MODE.READ | OPEN_MODE.WRITE | OPEN_MODE.EXCL
  };
  function stringToFlags(str) {
    const flags = stringFlagMap[str];
    return flags !== undefined ? flags : null;
  }
  var flagsToString = (() => {
    const stringFlagMapKeys = Object.keys(stringFlagMap);
    return (flags) => {
      for (let i = 0;i < stringFlagMapKeys.length; ++i) {
        const key = stringFlagMapKeys[i];
        if (stringFlagMap[key] === flags)
          return key;
      }
      return null;
    };
  })();
  function readAttrs(biOpt) {
    const flags = bufferParser.readUInt32BE();
    if (flags === undefined)
      return;
    const attrs = new Stats;
    if (flags & ATTR.SIZE) {
      const size = bufferParser.readUInt64BE(biOpt);
      if (size === undefined)
        return;
      attrs.size = size;
    }
    if (flags & ATTR.UIDGID) {
      const uid = bufferParser.readUInt32BE();
      const gid = bufferParser.readUInt32BE();
      if (gid === undefined)
        return;
      attrs.uid = uid;
      attrs.gid = gid;
    }
    if (flags & ATTR.PERMISSIONS) {
      const mode = bufferParser.readUInt32BE();
      if (mode === undefined)
        return;
      attrs.mode = mode;
    }
    if (flags & ATTR.ACMODTIME) {
      const atime = bufferParser.readUInt32BE();
      const mtime = bufferParser.readUInt32BE();
      if (mtime === undefined)
        return;
      attrs.atime = atime;
      attrs.mtime = mtime;
    }
    if (flags & ATTR.EXTENDED) {
      const count = bufferParser.readUInt32BE();
      if (count === undefined)
        return;
      const extended = {};
      for (let i = 0;i < count; ++i) {
        const type = bufferParser.readString(true);
        const data = bufferParser.readString();
        if (data === undefined)
          return;
        extended[type] = data;
      }
      attrs.extended = extended;
    }
    return attrs;
  }
  function sendOrBuffer(sftp, payload) {
    const ret = tryWritePayload(sftp, payload);
    if (ret !== undefined) {
      sftp._buffer.push(ret);
      return false;
    }
    return true;
  }
  function tryWritePayload(sftp, payload) {
    const outgoing = sftp.outgoing;
    if (outgoing.state !== "open")
      return;
    if (outgoing.window === 0) {
      sftp._waitWindow = true;
      sftp._chunkcb = drainBuffer;
      return payload;
    }
    let ret;
    const len = payload.length;
    let p = 0;
    while (len - p > 0 && outgoing.window > 0) {
      const actualLen = Math.min(len - p, outgoing.window, outgoing.packetSize);
      outgoing.window -= actualLen;
      if (outgoing.window === 0) {
        sftp._waitWindow = true;
        sftp._chunkcb = drainBuffer;
      }
      if (p === 0 && actualLen === len) {
        sftp._protocol.channelData(sftp.outgoing.id, payload);
      } else {
        sftp._protocol.channelData(sftp.outgoing.id, bufferSlice(payload, p, p + actualLen));
      }
      p += actualLen;
    }
    if (len - p > 0) {
      if (p > 0)
        ret = bufferSlice(payload, p, len);
      else
        ret = payload;
    }
    return ret;
  }
  function drainBuffer() {
    this._chunkcb = undefined;
    const buffer = this._buffer;
    let i = 0;
    while (i < buffer.length) {
      const payload = buffer[i];
      const ret = tryWritePayload(this, payload);
      if (ret !== undefined) {
        if (ret !== payload)
          buffer[i] = ret;
        if (i > 0)
          this._buffer = buffer.slice(i);
        return;
      }
      ++i;
    }
    if (i > 0)
      this._buffer = [];
  }
  function doFatalSFTPError(sftp, msg, noDebug) {
    const err = new Error(msg);
    err.level = "sftp-protocol";
    if (!noDebug && sftp._debug)
      sftp._debug(`SFTP: Inbound: ${msg}`);
    sftp.emit("error", err);
    sftp.destroy();
    cleanupRequests(sftp);
    return false;
  }
  function cleanupRequests(sftp) {
    const keys = Object.keys(sftp._requests);
    if (keys.length === 0)
      return;
    const reqs = sftp._requests;
    sftp._requests = {};
    const err = new Error("No response from server");
    for (let i = 0;i < keys.length; ++i) {
      const req = reqs[keys[i]];
      if (typeof req.cb === "function")
        req.cb(err);
    }
  }
  function requestLimits(sftp, cb) {
    if (!checkDead(sftp, cb))
      return;
    let p = 9;
    const buf = Buffer.allocUnsafe(4 + 1 + 4 + 4 + 18);
    writeUInt32BE(buf, buf.length - 4, 0);
    buf[4] = REQUEST.EXTENDED;
    const reqid = sftp._writeReqid = sftp._writeReqid + 1 & MAX_REQID;
    writeUInt32BE(buf, reqid, 5);
    writeUInt32BE(buf, 18, p);
    buf.utf8Write("limits@openssh.com", p += 4, 18);
    sftp._requests[reqid] = { extended: "limits@openssh.com", cb };
    const isBuffered = sendOrBuffer(sftp, buf);
    if (sftp._debug) {
      const which = isBuffered ? "Buffered" : "Sending";
      sftp._debug(`SFTP: Outbound: ${which} limits@openssh.com`);
    }
  }
  var CLIENT_HANDLERS = {
    [RESPONSE.VERSION]: (sftp, payload) => {
      if (sftp._version !== -1)
        return doFatalSFTPError(sftp, "Duplicate VERSION packet");
      const extensions = {};
      bufferParser.init(payload, 1);
      let version = bufferParser.readUInt32BE();
      while (bufferParser.avail()) {
        const extName = bufferParser.readString(true);
        const extData = bufferParser.readString(true);
        if (extData === undefined) {
          version = undefined;
          break;
        }
        extensions[extName] = extData;
      }
      bufferParser.clear();
      if (version === undefined)
        return doFatalSFTPError(sftp, "Malformed VERSION packet");
      if (sftp._debug) {
        const names = Object.keys(extensions);
        if (names.length) {
          sftp._debug(`SFTP: Inbound: Received VERSION (v${version}, exts:${names})`);
        } else {
          sftp._debug(`SFTP: Inbound: Received VERSION (v${version})`);
        }
      }
      sftp._version = version;
      sftp._extensions = extensions;
      if (extensions["limits@openssh.com"] === "1") {
        return requestLimits(sftp, (err, limits) => {
          if (!err) {
            if (limits.maxPktLen > 0)
              sftp._maxOutPktLen = limits.maxPktLen;
            if (limits.maxReadLen > 0)
              sftp._maxReadLen = limits.maxReadLen;
            if (limits.maxWriteLen > 0)
              sftp._maxWriteLen = limits.maxWriteLen;
            sftp.maxOpenHandles = limits.maxOpenHandles > 0 ? limits.maxOpenHandles : Infinity;
          }
          sftp.emit("ready");
        });
      }
      sftp.emit("ready");
    },
    [RESPONSE.STATUS]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const errorCode = bufferParser.readUInt32BE();
      const errorMsg = bufferParser.readString(true);
      bufferParser.clear();
      if (sftp._debug) {
        const jsonMsg = JSON.stringify(errorMsg);
        sftp._debug(`SFTP: Inbound: Received STATUS (id:${reqID}, ${errorCode}, ${jsonMsg})`);
      }
      const req = sftp._requests[reqID];
      delete sftp._requests[reqID];
      if (req && typeof req.cb === "function") {
        if (errorCode === STATUS_CODE.OK) {
          req.cb();
          return;
        }
        const err = new Error(errorMsg || STATUS_CODE_STR[errorCode] || "Unknown status");
        err.code = errorCode;
        req.cb(err);
      }
    },
    [RESPONSE.HANDLE]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      bufferParser.clear();
      if (handle === undefined) {
        if (reqID !== undefined)
          delete sftp._requests[reqID];
        return doFatalSFTPError(sftp, "Malformed HANDLE packet");
      }
      sftp._debug && sftp._debug(`SFTP: Inbound: Received HANDLE (id:${reqID})`);
      const req = sftp._requests[reqID];
      delete sftp._requests[reqID];
      if (req && typeof req.cb === "function")
        req.cb(undefined, handle);
    },
    [RESPONSE.DATA]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      let req;
      if (reqID !== undefined) {
        req = sftp._requests[reqID];
        delete sftp._requests[reqID];
      }
      if (req && typeof req.cb === "function") {
        if (req.buffer) {
          const nb = bufferParser.readString(req.buffer);
          bufferParser.clear();
          if (nb !== undefined) {
            sftp._debug && sftp._debug(`SFTP: Inbound: Received DATA (id:${reqID}, ${nb})`);
            req.cb(undefined, req.buffer, nb);
            return;
          }
        } else {
          const data = bufferParser.readString();
          bufferParser.clear();
          if (data !== undefined) {
            sftp._debug && sftp._debug(`SFTP: Inbound: Received DATA (id:${reqID}, ${data.length})`);
            req.cb(undefined, data);
            return;
          }
        }
      } else {
        const nb = bufferParser.skipString();
        bufferParser.clear();
        if (nb !== undefined) {
          sftp._debug && sftp._debug(`SFTP: Inbound: Received DATA (id:${reqID}, ${nb})`);
          return;
        }
      }
      return doFatalSFTPError(sftp, "Malformed DATA packet");
    },
    [RESPONSE.NAME]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      let req;
      if (reqID !== undefined) {
        req = sftp._requests[reqID];
        delete sftp._requests[reqID];
      }
      const count = bufferParser.readUInt32BE();
      if (count !== undefined) {
        let names = [];
        for (let i = 0;i < count; ++i) {
          const filename = bufferParser.readString(true);
          const longname = bufferParser.readString(true);
          const attrs = readAttrs(sftp._biOpt);
          if (attrs === undefined) {
            names = undefined;
            break;
          }
          names.push({ filename, longname, attrs });
        }
        if (names !== undefined) {
          sftp._debug && sftp._debug(`SFTP: Inbound: Received NAME (id:${reqID}, ${names.length})`);
          bufferParser.clear();
          if (req && typeof req.cb === "function")
            req.cb(undefined, names);
          return;
        }
      }
      bufferParser.clear();
      return doFatalSFTPError(sftp, "Malformed NAME packet");
    },
    [RESPONSE.ATTRS]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      let req;
      if (reqID !== undefined) {
        req = sftp._requests[reqID];
        delete sftp._requests[reqID];
      }
      const attrs = readAttrs(sftp._biOpt);
      bufferParser.clear();
      if (attrs !== undefined) {
        sftp._debug && sftp._debug(`SFTP: Inbound: Received ATTRS (id:${reqID})`);
        if (req && typeof req.cb === "function")
          req.cb(undefined, attrs);
        return;
      }
      return doFatalSFTPError(sftp, "Malformed ATTRS packet");
    },
    [RESPONSE.EXTENDED]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      if (reqID !== undefined) {
        const req = sftp._requests[reqID];
        if (req) {
          delete sftp._requests[reqID];
          switch (req.extended) {
            case "statvfs@openssh.com":
            case "fstatvfs@openssh.com": {
              const biOpt = sftp._biOpt;
              const stats = {
                f_bsize: bufferParser.readUInt64BE(biOpt),
                f_frsize: bufferParser.readUInt64BE(biOpt),
                f_blocks: bufferParser.readUInt64BE(biOpt),
                f_bfree: bufferParser.readUInt64BE(biOpt),
                f_bavail: bufferParser.readUInt64BE(biOpt),
                f_files: bufferParser.readUInt64BE(biOpt),
                f_ffree: bufferParser.readUInt64BE(biOpt),
                f_favail: bufferParser.readUInt64BE(biOpt),
                f_sid: bufferParser.readUInt64BE(biOpt),
                f_flag: bufferParser.readUInt64BE(biOpt),
                f_namemax: bufferParser.readUInt64BE(biOpt)
              };
              if (stats.f_namemax === undefined)
                break;
              if (sftp._debug) {
                sftp._debug("SFTP: Inbound: Received EXTENDED_REPLY " + `(id:${reqID}, ${req.extended})`);
              }
              bufferParser.clear();
              if (typeof req.cb === "function")
                req.cb(undefined, stats);
              return;
            }
            case "limits@openssh.com": {
              const limits = {
                maxPktLen: bufferParser.readUInt64BE(),
                maxReadLen: bufferParser.readUInt64BE(),
                maxWriteLen: bufferParser.readUInt64BE(),
                maxOpenHandles: bufferParser.readUInt64BE()
              };
              if (limits.maxOpenHandles === undefined)
                break;
              if (sftp._debug) {
                sftp._debug("SFTP: Inbound: Received EXTENDED_REPLY " + `(id:${reqID}, ${req.extended})`);
              }
              bufferParser.clear();
              if (typeof req.cb === "function")
                req.cb(undefined, limits);
              return;
            }
            case "users-groups-by-id@openssh.com": {
              const usernameCount = bufferParser.readUInt32BE();
              if (usernameCount === undefined)
                break;
              const usernames = new Array(usernameCount);
              for (let i = 0;i < usernames.length; ++i)
                usernames[i] = bufferParser.readString(true);
              const groupnameCount = bufferParser.readUInt32BE();
              if (groupnameCount === undefined)
                break;
              const groupnames = new Array(groupnameCount);
              for (let i = 0;i < groupnames.length; ++i)
                groupnames[i] = bufferParser.readString(true);
              if (groupnames.length > 0 && groupnames[groupnames.length - 1] === undefined) {
                break;
              }
              if (sftp._debug) {
                sftp._debug("SFTP: Inbound: Received EXTENDED_REPLY " + `(id:${reqID}, ${req.extended})`);
              }
              bufferParser.clear();
              if (typeof req.cb === "function")
                req.cb(undefined, usernames, groupnames);
              return;
            }
            default:
              sftp._debug && sftp._debug(`SFTP: Inbound: Received EXTENDED_REPLY (id:${reqID}, ???)`);
              bufferParser.clear();
              if (typeof req.cb === "function")
                req.cb();
              return;
          }
        } else {
          sftp._debug && sftp._debug(`SFTP: Inbound: Received EXTENDED_REPLY (id:${reqID}, ???)`);
          bufferParser.clear();
          return;
        }
      }
      bufferParser.clear();
      return doFatalSFTPError(sftp, "Malformed EXTENDED_REPLY packet");
    }
  };
  var SERVER_HANDLERS = {
    [REQUEST.INIT]: (sftp, payload) => {
      if (sftp._version !== -1)
        return doFatalSFTPError(sftp, "Duplicate INIT packet");
      const extensions = {};
      bufferParser.init(payload, 1);
      let version = bufferParser.readUInt32BE();
      while (bufferParser.avail()) {
        const extName = bufferParser.readString(true);
        const extData = bufferParser.readString(true);
        if (extData === undefined) {
          version = undefined;
          break;
        }
        extensions[extName] = extData;
      }
      bufferParser.clear();
      if (version === undefined)
        return doFatalSFTPError(sftp, "Malformed INIT packet");
      if (sftp._debug) {
        const names = Object.keys(extensions);
        if (names.length) {
          sftp._debug(`SFTP: Inbound: Received INIT (v${version}, exts:${names})`);
        } else {
          sftp._debug(`SFTP: Inbound: Received INIT (v${version})`);
        }
      }
      sendOrBuffer(sftp, SERVER_VERSION_BUFFER);
      sftp._version = version;
      sftp._extensions = extensions;
      sftp.emit("ready");
    },
    [REQUEST.OPEN]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const filename = bufferParser.readString(true);
      const pflags = bufferParser.readUInt32BE();
      const attrs = readAttrs(sftp._biOpt);
      bufferParser.clear();
      if (attrs === undefined)
        return doFatalSFTPError(sftp, "Malformed OPEN packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received OPEN (id:${reqID})`);
      if (!sftp.emit("OPEN", reqID, filename, pflags, attrs)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.CLOSE]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      bufferParser.clear();
      if (handle === undefined || handle.length > 256)
        return doFatalSFTPError(sftp, "Malformed CLOSE packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received CLOSE (id:${reqID})`);
      if (!sftp.emit("CLOSE", reqID, handle)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.READ]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      const offset = bufferParser.readUInt64BE(sftp._biOpt);
      const len = bufferParser.readUInt32BE();
      bufferParser.clear();
      if (len === undefined || handle.length > 256)
        return doFatalSFTPError(sftp, "Malformed READ packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received READ (id:${reqID})`);
      if (!sftp.emit("READ", reqID, handle, offset, len)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.WRITE]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      const offset = bufferParser.readUInt64BE(sftp._biOpt);
      const data = bufferParser.readString();
      bufferParser.clear();
      if (data === undefined || handle.length > 256)
        return doFatalSFTPError(sftp, "Malformed WRITE packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received WRITE (id:${reqID})`);
      if (!sftp.emit("WRITE", reqID, handle, offset, data)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.LSTAT]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed LSTAT packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received LSTAT (id:${reqID})`);
      if (!sftp.emit("LSTAT", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.FSTAT]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      bufferParser.clear();
      if (handle === undefined || handle.length > 256)
        return doFatalSFTPError(sftp, "Malformed FSTAT packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received FSTAT (id:${reqID})`);
      if (!sftp.emit("FSTAT", reqID, handle)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.SETSTAT]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      const attrs = readAttrs(sftp._biOpt);
      bufferParser.clear();
      if (attrs === undefined)
        return doFatalSFTPError(sftp, "Malformed SETSTAT packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received SETSTAT (id:${reqID})`);
      if (!sftp.emit("SETSTAT", reqID, path, attrs)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.FSETSTAT]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      const attrs = readAttrs(sftp._biOpt);
      bufferParser.clear();
      if (attrs === undefined || handle.length > 256)
        return doFatalSFTPError(sftp, "Malformed FSETSTAT packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received FSETSTAT (id:${reqID})`);
      if (!sftp.emit("FSETSTAT", reqID, handle, attrs)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.OPENDIR]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed OPENDIR packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received OPENDIR (id:${reqID})`);
      if (!sftp.emit("OPENDIR", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.READDIR]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const handle = bufferParser.readString();
      bufferParser.clear();
      if (handle === undefined || handle.length > 256)
        return doFatalSFTPError(sftp, "Malformed READDIR packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received READDIR (id:${reqID})`);
      if (!sftp.emit("READDIR", reqID, handle)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.REMOVE]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed REMOVE packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received REMOVE (id:${reqID})`);
      if (!sftp.emit("REMOVE", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.MKDIR]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      const attrs = readAttrs(sftp._biOpt);
      bufferParser.clear();
      if (attrs === undefined)
        return doFatalSFTPError(sftp, "Malformed MKDIR packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received MKDIR (id:${reqID})`);
      if (!sftp.emit("MKDIR", reqID, path, attrs)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.RMDIR]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed RMDIR packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received RMDIR (id:${reqID})`);
      if (!sftp.emit("RMDIR", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.REALPATH]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed REALPATH packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received REALPATH (id:${reqID})`);
      if (!sftp.emit("REALPATH", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.STAT]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed STAT packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received STAT (id:${reqID})`);
      if (!sftp.emit("STAT", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.RENAME]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const oldPath = bufferParser.readString(true);
      const newPath = bufferParser.readString(true);
      bufferParser.clear();
      if (newPath === undefined)
        return doFatalSFTPError(sftp, "Malformed RENAME packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received RENAME (id:${reqID})`);
      if (!sftp.emit("RENAME", reqID, oldPath, newPath)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.READLINK]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const path = bufferParser.readString(true);
      bufferParser.clear();
      if (path === undefined)
        return doFatalSFTPError(sftp, "Malformed READLINK packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received READLINK (id:${reqID})`);
      if (!sftp.emit("READLINK", reqID, path)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.SYMLINK]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const linkPath = bufferParser.readString(true);
      const targetPath = bufferParser.readString(true);
      bufferParser.clear();
      if (targetPath === undefined)
        return doFatalSFTPError(sftp, "Malformed SYMLINK packet");
      sftp._debug && sftp._debug(`SFTP: Inbound: Received SYMLINK (id:${reqID})`);
      let handled;
      if (sftp._isOpenSSH) {
        handled = sftp.emit("SYMLINK", reqID, targetPath, linkPath);
      } else {
        handled = sftp.emit("SYMLINK", reqID, linkPath, targetPath);
      }
      if (!handled) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    },
    [REQUEST.EXTENDED]: (sftp, payload) => {
      bufferParser.init(payload, 1);
      const reqID = bufferParser.readUInt32BE();
      const extName = bufferParser.readString(true);
      if (extName === undefined) {
        bufferParser.clear();
        return doFatalSFTPError(sftp, "Malformed EXTENDED packet");
      }
      let extData;
      if (bufferParser.avail())
        extData = bufferParser.readRaw();
      bufferParser.clear();
      sftp._debug && sftp._debug(`SFTP: Inbound: Received EXTENDED (id:${reqID})`);
      if (!sftp.emit("EXTENDED", reqID, extName, extData)) {
        sftp.status(reqID, STATUS_CODE.OP_UNSUPPORTED);
      }
    }
  };
  var {
    ERR_INVALID_ARG_TYPE,
    ERR_OUT_OF_RANGE,
    validateNumber
  } = require_node_fs_compat();
  var kMinPoolSpace = 128;
  var pool;
  var poolFragments = [];
  function allocNewPool(poolSize) {
    if (poolFragments.length > 0)
      pool = poolFragments.pop();
    else
      pool = Buffer.allocUnsafe(poolSize);
    pool.used = 0;
  }
  function checkPosition(pos, name) {
    if (!Number.isSafeInteger(pos)) {
      validateNumber(pos, name);
      if (!Number.isInteger(pos))
        throw new ERR_OUT_OF_RANGE(name, "an integer", pos);
      throw new ERR_OUT_OF_RANGE(name, ">= 0 and <= 2 ** 53 - 1", pos);
    }
    if (pos < 0)
      throw new ERR_OUT_OF_RANGE(name, ">= 0 and <= 2 ** 53 - 1", pos);
  }
  function roundUpToMultipleOf8(n) {
    return n + 7 & ~7;
  }
  function ReadStream(sftp, path, options) {
    if (options === undefined)
      options = {};
    else if (typeof options === "string")
      options = { encoding: options };
    else if (options === null || typeof options !== "object")
      throw new TypeError('"options" argument must be a string or an object');
    else
      options = Object.create(options);
    if (options.highWaterMark === undefined)
      options.highWaterMark = 64 * 1024;
    options.emitClose = false;
    options.autoDestroy = false;
    ReadableStream.call(this, options);
    this.path = path;
    this.flags = options.flags === undefined ? "r" : options.flags;
    this.mode = options.mode === undefined ? 438 : options.mode;
    this.start = options.start;
    this.end = options.end;
    this.autoClose = options.autoClose === undefined ? true : options.autoClose;
    this.pos = 0;
    this.bytesRead = 0;
    this.isClosed = false;
    this.handle = options.handle === undefined ? null : options.handle;
    this.sftp = sftp;
    this._opening = false;
    if (this.start !== undefined) {
      checkPosition(this.start, "start");
      this.pos = this.start;
    }
    if (this.end === undefined) {
      this.end = Infinity;
    } else if (this.end !== Infinity) {
      checkPosition(this.end, "end");
      if (this.start !== undefined && this.start > this.end) {
        throw new ERR_OUT_OF_RANGE("start", `<= "end" (here: ${this.end})`, this.start);
      }
    }
    this.on("end", function() {
      if (this.autoClose)
        this.destroy();
    });
    if (!Buffer.isBuffer(this.handle))
      this.open();
  }
  inherits(ReadStream, ReadableStream);
  ReadStream.prototype.open = function() {
    if (this._opening)
      return;
    this._opening = true;
    this.sftp.open(this.path, this.flags, this.mode, (er, handle) => {
      this._opening = false;
      if (er) {
        this.emit("error", er);
        if (this.autoClose)
          this.destroy();
        return;
      }
      this.handle = handle;
      this.emit("open", handle);
      this.emit("ready");
      this.read();
    });
  };
  ReadStream.prototype._read = function(n) {
    if (!Buffer.isBuffer(this.handle))
      return this.once("open", () => this._read(n));
    if (this.destroyed)
      return;
    if (!pool || pool.length - pool.used < kMinPoolSpace) {
      allocNewPool(this.readableHighWaterMark || this._readableState.highWaterMark);
    }
    const thisPool = pool;
    let toRead = Math.min(pool.length - pool.used, n);
    const start = pool.used;
    if (this.end !== undefined)
      toRead = Math.min(this.end - this.pos + 1, toRead);
    if (toRead <= 0)
      return this.push(null);
    this.sftp.read(this.handle, pool, pool.used, toRead, this.pos, (er, bytesRead) => {
      if (er) {
        this.emit("error", er);
        if (this.autoClose)
          this.destroy();
        return;
      }
      let b = null;
      if (start + toRead === thisPool.used && thisPool === pool) {
        thisPool.used = roundUpToMultipleOf8(thisPool.used + bytesRead - toRead);
      } else {
        const alignedEnd = start + toRead & ~7;
        const alignedStart = roundUpToMultipleOf8(start + bytesRead);
        if (alignedEnd - alignedStart >= kMinPoolSpace)
          poolFragments.push(thisPool.slice(alignedStart, alignedEnd));
      }
      if (bytesRead > 0) {
        this.bytesRead += bytesRead;
        b = thisPool.slice(start, start + bytesRead);
      }
      this.pos += bytesRead;
      this.push(b);
    });
    pool.used = roundUpToMultipleOf8(pool.used + toRead);
  };
  ReadStream.prototype._destroy = function(err, cb) {
    if (this._opening && !Buffer.isBuffer(this.handle)) {
      this.once("open", closeStream.bind(null, this, cb, err));
      return;
    }
    closeStream(this, cb, err);
    this.handle = null;
    this._opening = false;
  };
  function closeStream(stream, cb, err) {
    if (!stream.handle)
      return onclose();
    stream.sftp.close(stream.handle, onclose);
    function onclose(er) {
      er = er || err;
      cb(er);
      stream.isClosed = true;
      if (!er)
        stream.emit("close");
    }
  }
  ReadStream.prototype.close = function(cb) {
    this.destroy(null, cb);
  };
  Object.defineProperty(ReadStream.prototype, "pending", {
    get() {
      return this.handle === null;
    },
    configurable: true
  });
  function WriteStream(sftp, path, options) {
    if (options === undefined)
      options = {};
    else if (typeof options === "string")
      options = { encoding: options };
    else if (options === null || typeof options !== "object")
      throw new TypeError('"options" argument must be a string or an object');
    else
      options = Object.create(options);
    options.emitClose = false;
    options.autoDestroy = false;
    WritableStream.call(this, options);
    this.path = path;
    this.flags = options.flags === undefined ? "w" : options.flags;
    this.mode = options.mode === undefined ? 438 : options.mode;
    this.start = options.start;
    this.autoClose = options.autoClose === undefined ? true : options.autoClose;
    this.pos = 0;
    this.bytesWritten = 0;
    this.isClosed = false;
    this.handle = options.handle === undefined ? null : options.handle;
    this.sftp = sftp;
    this._opening = false;
    if (this.start !== undefined) {
      checkPosition(this.start, "start");
      this.pos = this.start;
    }
    if (options.encoding)
      this.setDefaultEncoding(options.encoding);
    this.on("finish", function() {
      if (this._writableState.finalCalled)
        return;
      if (this.autoClose)
        this.destroy();
    });
    if (!Buffer.isBuffer(this.handle))
      this.open();
  }
  inherits(WriteStream, WritableStream);
  WriteStream.prototype._final = function(cb) {
    if (this.autoClose)
      this.destroy();
    cb();
  };
  WriteStream.prototype.open = function() {
    if (this._opening)
      return;
    this._opening = true;
    this.sftp.open(this.path, this.flags, this.mode, (er, handle) => {
      this._opening = false;
      if (er) {
        this.emit("error", er);
        if (this.autoClose)
          this.destroy();
        return;
      }
      this.handle = handle;
      const tryAgain = (err) => {
        if (err) {
          this.sftp.chmod(this.path, this.mode, (err_) => tryAgain());
          return;
        }
        if (this.flags[0] === "a") {
          const tryStat = (err, st) => {
            if (err) {
              this.sftp.stat(this.path, (err_, st_) => {
                if (err_) {
                  this.destroy();
                  this.emit("error", err);
                  return;
                }
                tryStat(null, st_);
              });
              return;
            }
            this.pos = st.size;
            this.emit("open", handle);
            this.emit("ready");
          };
          this.sftp.fstat(handle, tryStat);
          return;
        }
        this.emit("open", handle);
        this.emit("ready");
      };
      this.sftp.fchmod(handle, this.mode, tryAgain);
    });
  };
  WriteStream.prototype._write = function(data, encoding, cb) {
    if (!Buffer.isBuffer(data)) {
      const err = new ERR_INVALID_ARG_TYPE("data", "Buffer", data);
      return this.emit("error", err);
    }
    if (!Buffer.isBuffer(this.handle)) {
      return this.once("open", function() {
        this._write(data, encoding, cb);
      });
    }
    this.sftp.write(this.handle, data, 0, data.length, this.pos, (er, bytes) => {
      if (er) {
        if (this.autoClose)
          this.destroy();
        return cb(er);
      }
      this.bytesWritten += bytes;
      cb();
    });
    this.pos += data.length;
  };
  WriteStream.prototype._writev = function(data, cb) {
    if (!Buffer.isBuffer(this.handle)) {
      return this.once("open", function() {
        this._writev(data, cb);
      });
    }
    const sftp = this.sftp;
    const handle = this.handle;
    let writesLeft = data.length;
    const onwrite = (er, bytes) => {
      if (er) {
        this.destroy();
        return cb(er);
      }
      this.bytesWritten += bytes;
      if (--writesLeft === 0)
        cb();
    };
    for (let i = 0;i < data.length; ++i) {
      const chunk = data[i].chunk;
      sftp.write(handle, chunk, 0, chunk.length, this.pos, onwrite);
      this.pos += chunk.length;
    }
  };
  if (typeof WritableStream.prototype.destroy !== "function")
    WriteStream.prototype.destroy = ReadStream.prototype.destroy;
  WriteStream.prototype._destroy = ReadStream.prototype._destroy;
  WriteStream.prototype.close = function(cb) {
    if (cb) {
      if (this.isClosed) {
        process.nextTick(cb);
        return;
      }
      this.on("close", cb);
    }
    if (!this.autoClose)
      this.on("finish", this.destroy.bind(this));
    this.end();
  };
  WriteStream.prototype.destroySoon = WriteStream.prototype.end;
  Object.defineProperty(WriteStream.prototype, "pending", {
    get() {
      return this.handle === null;
    },
    configurable: true
  });
  module.exports = {
    flagsToString,
    OPEN_MODE,
    SFTP,
    Stats,
    STATUS_CODE,
    stringToFlags
  };
});

// node_modules/ssh2/lib/Channel.js
var require_Channel = __commonJS(function(exports, module) {
  var {
    Duplex: DuplexStream,
    Readable: ReadableStream,
    Writable: WritableStream
  } = __require("stream");
  var {
    CHANNEL_EXTENDED_DATATYPE: { STDERR }
  } = require_constants();
  var { bufferSlice } = require_utils();
  var PACKET_SIZE = 32 * 1024;
  var MAX_WINDOW = 2 * 1024 * 1024;
  var WINDOW_THRESHOLD = MAX_WINDOW / 2;

  class ClientStderr extends ReadableStream {
    constructor(channel, streamOpts) {
      super(streamOpts);
      this._channel = channel;
    }
    _read(n) {
      if (this._channel._waitChanDrain) {
        this._channel._waitChanDrain = false;
        if (this._channel.incoming.window <= WINDOW_THRESHOLD)
          windowAdjust(this._channel);
      }
    }
  }

  class ServerStderr extends WritableStream {
    constructor(channel) {
      super({ highWaterMark: MAX_WINDOW });
      this._channel = channel;
    }
    _write(data, encoding, cb) {
      const channel = this._channel;
      const protocol = channel._client._protocol;
      const outgoing = channel.outgoing;
      const packetSize = outgoing.packetSize;
      const id = outgoing.id;
      let window2 = outgoing.window;
      const len = data.length;
      let p = 0;
      if (outgoing.state !== "open")
        return;
      while (len - p > 0 && window2 > 0) {
        let sliceLen = len - p;
        if (sliceLen > window2)
          sliceLen = window2;
        if (sliceLen > packetSize)
          sliceLen = packetSize;
        if (p === 0 && sliceLen === len)
          protocol.channelExtData(id, data, STDERR);
        else
          protocol.channelExtData(id, bufferSlice(data, p, p + sliceLen), STDERR);
        p += sliceLen;
        window2 -= sliceLen;
      }
      outgoing.window = window2;
      if (len - p > 0) {
        if (window2 === 0)
          channel._waitWindow = true;
        if (p > 0)
          channel._chunkErr = bufferSlice(data, p, len);
        else
          channel._chunkErr = data;
        channel._chunkcbErr = cb;
        return;
      }
      cb();
    }
  }

  class Channel extends DuplexStream {
    constructor(client, info, opts) {
      const streamOpts = {
        highWaterMark: MAX_WINDOW,
        allowHalfOpen: !opts || opts && opts.allowHalfOpen !== false,
        emitClose: false
      };
      super(streamOpts);
      this.allowHalfOpen = streamOpts.allowHalfOpen;
      const server = !!(opts && opts.server);
      this.server = server;
      this.type = info.type;
      this.subtype = undefined;
      this.incoming = info.incoming;
      this.outgoing = info.outgoing;
      this._callbacks = [];
      this._client = client;
      this._hasX11 = false;
      this._exit = {
        code: undefined,
        signal: undefined,
        dump: undefined,
        desc: undefined
      };
      this.stdin = this.stdout = this;
      if (server)
        this.stderr = new ServerStderr(this);
      else
        this.stderr = new ClientStderr(this, streamOpts);
      this._waitWindow = false;
      this._waitChanDrain = false;
      this._chunk = undefined;
      this._chunkcb = undefined;
      this._chunkErr = undefined;
      this._chunkcbErr = undefined;
      this.on("finish", onFinish).on("prefinish", onFinish);
      this.on("end", onEnd).on("close", onEnd);
    }
    _read(n) {
      if (this._waitChanDrain) {
        this._waitChanDrain = false;
        if (this.incoming.window <= WINDOW_THRESHOLD)
          windowAdjust(this);
      }
    }
    _write(data, encoding, cb) {
      const protocol = this._client._protocol;
      const outgoing = this.outgoing;
      const packetSize = outgoing.packetSize;
      const id = outgoing.id;
      let window2 = outgoing.window;
      const len = data.length;
      let p = 0;
      if (outgoing.state !== "open")
        return;
      while (len - p > 0 && window2 > 0) {
        let sliceLen = len - p;
        if (sliceLen > window2)
          sliceLen = window2;
        if (sliceLen > packetSize)
          sliceLen = packetSize;
        if (p === 0 && sliceLen === len)
          protocol.channelData(id, data);
        else
          protocol.channelData(id, bufferSlice(data, p, p + sliceLen));
        p += sliceLen;
        window2 -= sliceLen;
      }
      outgoing.window = window2;
      if (len - p > 0) {
        if (window2 === 0)
          this._waitWindow = true;
        if (p > 0)
          this._chunk = bufferSlice(data, p, len);
        else
          this._chunk = data;
        this._chunkcb = cb;
        return;
      }
      cb();
    }
    eof() {
      if (this.outgoing.state === "open") {
        this.outgoing.state = "eof";
        this._client._protocol.channelEOF(this.outgoing.id);
      }
    }
    close() {
      if (this.outgoing.state === "open" || this.outgoing.state === "eof") {
        if ((this._chunk || this._chunkErr) && this.writableEnded && !this.writableFinished) {
          if (!this._closeOnFinish) {
            this._closeOnFinish = true;
            this.once("finish", () => this.close());
          }
          return;
        }
        this.outgoing.state = "closing";
        this._client._protocol.channelClose(this.outgoing.id);
      }
    }
    destroy() {
      this.end();
      this.close();
      return this;
    }
    setWindow(rows, cols, height, width) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (this.type === "session" && (this.subtype === "shell" || this.subtype === "exec") && this.writable && this.outgoing.state === "open") {
        this._client._protocol.windowChange(this.outgoing.id, rows, cols, height, width);
      }
    }
    signal(signalName) {
      if (this.server)
        throw new Error("Client-only method called in server mode");
      if (this.type === "session" && this.writable && this.outgoing.state === "open") {
        this._client._protocol.signal(this.outgoing.id, signalName);
      }
    }
    exit(statusOrSignal, coreDumped, msg) {
      if (!this.server)
        throw new Error("Server-only method called in client mode");
      if (this.type === "session" && this.writable && this.outgoing.state === "open") {
        if (typeof statusOrSignal === "number") {
          this._client._protocol.exitStatus(this.outgoing.id, statusOrSignal);
        } else {
          this._client._protocol.exitSignal(this.outgoing.id, statusOrSignal, coreDumped, msg);
        }
      }
    }
  }
  function onFinish() {
    this.eof();
    if (this.server || !this.allowHalfOpen)
      this.close();
    this.writable = false;
  }
  function onEnd() {
    this.readable = false;
  }
  function windowAdjust(self2) {
    if (self2.outgoing.state === "closed" || self2.outgoing.state === "closing")
      return;
    const amt = MAX_WINDOW - self2.incoming.window;
    if (amt <= 0)
      return;
    self2.incoming.window += amt;
    self2._client._protocol.channelWindowAdjust(self2.outgoing.id, amt);
  }
  module.exports = {
    Channel,
    MAX_WINDOW,
    PACKET_SIZE,
    windowAdjust,
    WINDOW_THRESHOLD
  };
});

// node_modules/ssh2/lib/utils.js
var require_utils2 = __commonJS(function(exports, module) {
  var { SFTP } = require_SFTP();
  var MAX_CHANNEL = 2 ** 32 - 1;
  function onChannelOpenFailure(self2, recipient, info, cb) {
    self2._chanMgr.remove(recipient);
    if (typeof cb !== "function")
      return;
    let err;
    if (info instanceof Error) {
      err = info;
    } else if (typeof info === "object" && info !== null) {
      err = new Error(`(SSH) Channel open failure: ${info.description}`);
      err.reason = info.reason;
    } else {
      err = new Error("(SSH) Channel open failure: server closed channel unexpectedly");
      err.reason = "";
    }
    cb(err);
  }
  function onCHANNEL_CLOSE(self2, recipient, channel, err, dead) {
    if (typeof channel === "function") {
      onChannelOpenFailure(self2, recipient, err, channel);
      return;
    }
    if (typeof channel !== "object" || channel === null)
      return;
    if (channel.incoming && channel.incoming.state === "closed")
      return;
    self2._chanMgr.remove(recipient);
    if (channel.server && channel.constructor.name === "Session")
      return;
    channel.incoming.state = "closed";
    if (channel.readable)
      channel.push(null);
    if (channel.server) {
      if (channel.stderr.writable)
        channel.stderr.end();
    } else if (channel.stderr.readable) {
      channel.stderr.push(null);
    }
    if ((channel.outgoing.state === "open" || channel.outgoing.state === "eof") && !dead) {
      if (channel.constructor === SFTP)
        channel.destroy();
      else
        channel.close();
    }
    if (channel.outgoing.state === "closing")
      channel.outgoing.state = "closed";
    const readState = channel._readableState;
    const writeState = channel._writableState;
    if (writeState && !writeState.ending && !writeState.finished && !dead)
      channel.end();
    const chanCallbacks = channel._callbacks;
    channel._callbacks = [];
    for (let i = 0;i < chanCallbacks.length; ++i)
      chanCallbacks[i](true);
    if (channel.server) {
      if (!channel.readable || channel.destroyed || readState && readState.endEmitted) {
        channel.emit("close");
      } else {
        channel.once("end", () => channel.emit("close"));
      }
    } else {
      let doClose;
      switch (channel.type) {
        case "direct-streamlocal@openssh.com":
        case "direct-tcpip":
          doClose = () => channel.emit("close");
          break;
        default: {
          const exit = channel._exit;
          doClose = () => {
            if (exit.code === null)
              channel.emit("close", exit.code, exit.signal, exit.dump, exit.desc);
            else
              channel.emit("close", exit.code);
          };
        }
      }
      if (!channel.readable || channel.destroyed || readState && readState.endEmitted) {
        doClose();
      } else {
        channel.once("end", doClose);
      }
      const errReadState = channel.stderr._readableState;
      if (!channel.stderr.readable || channel.stderr.destroyed || errReadState && errReadState.endEmitted) {
        channel.stderr.emit("close");
      } else {
        channel.stderr.once("end", () => channel.stderr.emit("close"));
      }
    }
  }

  class ChannelManager {
    constructor(client) {
      this._client = client;
      this._channels = {};
      this._cur = -1;
      this._count = 0;
    }
    add(val) {
      let id;
      if (this._cur < MAX_CHANNEL) {
        id = ++this._cur;
      } else if (this._count === 0) {
        this._cur = 0;
        id = 0;
      } else {
        const channels = this._channels;
        for (let i = 0;i < MAX_CHANNEL; ++i) {
          if (channels[i] === undefined) {
            id = i;
            break;
          }
        }
      }
      if (id === undefined)
        return -1;
      this._channels[id] = val || true;
      ++this._count;
      return id;
    }
    update(id, val) {
      if (typeof id !== "number" || id < 0 || id >= MAX_CHANNEL || !isFinite(id))
        throw new Error(`Invalid channel id: ${id}`);
      if (val && this._channels[id])
        this._channels[id] = val;
    }
    get(id) {
      if (typeof id !== "number" || id < 0 || id >= MAX_CHANNEL || !isFinite(id))
        throw new Error(`Invalid channel id: ${id}`);
      return this._channels[id];
    }
    remove(id) {
      if (typeof id !== "number" || id < 0 || id >= MAX_CHANNEL || !isFinite(id))
        throw new Error(`Invalid channel id: ${id}`);
      if (this._channels[id]) {
        delete this._channels[id];
        if (this._count)
          --this._count;
      }
    }
    cleanup(err) {
      const channels = this._channels;
      this._channels = {};
      this._cur = -1;
      this._count = 0;
      const chanIDs = Object.keys(channels);
      const client = this._client;
      for (let i = 0;i < chanIDs.length; ++i) {
        const id = +chanIDs[i];
        const channel = channels[id];
        onCHANNEL_CLOSE(client, id, channel._channel || channel, err, true);
      }
    }
    iterate(fn) {
      if (!this._count)
        return;
      const channels = this._channels;
      const chanIDs = Object.keys(channels);
      for (let i = 0;i < chanIDs.length; ++i) {
        const id = +chanIDs[i];
        if (fn(id, channels[id]) === false)
          return;
      }
    }
  }
  var isRegExp = /* @__PURE__ */ (() => {
    const toString = Object.prototype.toString;
    return (val) => toString.call(val) === "[object RegExp]";
  })();
  function generateAlgorithmList(algoList, defaultList, supportedList) {
    if (Array.isArray(algoList) && algoList.length > 0) {
      for (let i = 0;i < algoList.length; ++i) {
        if (supportedList.indexOf(algoList[i]) === -1)
          throw new Error(`Unsupported algorithm: ${algoList[i]}`);
      }
      return algoList;
    }
    if (typeof algoList === "object" && algoList !== null) {
      const keys = Object.keys(algoList);
      let list = defaultList;
      for (let i = 0;i < keys.length; ++i) {
        const key = keys[i];
        let val = algoList[key];
        switch (key) {
          case "append":
            if (!Array.isArray(val))
              val = [val];
            if (Array.isArray(val)) {
              for (let j = 0;j < val.length; ++j) {
                const append = val[j];
                if (typeof append === "string") {
                  if (!append || list.indexOf(append) !== -1)
                    continue;
                  if (supportedList.indexOf(append) === -1)
                    throw new Error(`Unsupported algorithm: ${append}`);
                  if (list === defaultList)
                    list = list.slice();
                  list.push(append);
                } else if (isRegExp(append)) {
                  for (let k = 0;k < supportedList.length; ++k) {
                    const algo = supportedList[k];
                    if (append.test(algo)) {
                      if (list.indexOf(algo) !== -1)
                        continue;
                      if (list === defaultList)
                        list = list.slice();
                      list.push(algo);
                    }
                  }
                }
              }
            }
            break;
          case "prepend":
            if (!Array.isArray(val))
              val = [val];
            if (Array.isArray(val)) {
              for (let j = val.length;j >= 0; --j) {
                const prepend = val[j];
                if (typeof prepend === "string") {
                  if (!prepend || list.indexOf(prepend) !== -1)
                    continue;
                  if (supportedList.indexOf(prepend) === -1)
                    throw new Error(`Unsupported algorithm: ${prepend}`);
                  if (list === defaultList)
                    list = list.slice();
                  list.unshift(prepend);
                } else if (isRegExp(prepend)) {
                  for (let k = supportedList.length;k >= 0; --k) {
                    const algo = supportedList[k];
                    if (prepend.test(algo)) {
                      if (list.indexOf(algo) !== -1)
                        continue;
                      if (list === defaultList)
                        list = list.slice();
                      list.unshift(algo);
                    }
                  }
                }
              }
            }
            break;
          case "remove":
            if (!Array.isArray(val))
              val = [val];
            if (Array.isArray(val)) {
              for (let j = 0;j < val.length; ++j) {
                const search = val[j];
                if (typeof search === "string") {
                  if (!search)
                    continue;
                  const idx = list.indexOf(search);
                  if (idx === -1)
                    continue;
                  if (list === defaultList)
                    list = list.slice();
                  list.splice(idx, 1);
                } else if (isRegExp(search)) {
                  for (let k = 0;k < list.length; ++k) {
                    if (search.test(list[k])) {
                      if (list === defaultList)
                        list = list.slice();
                      list.splice(k, 1);
                      --k;
                    }
                  }
                }
              }
            }
            break;
        }
      }
      return list;
    }
    return defaultList;
  }
  module.exports = {
    ChannelManager,
    generateAlgorithmList,
    onChannelOpenFailure,
    onCHANNEL_CLOSE,
    isWritable: (stream) => {
      return stream && stream.writable && stream._readableState && stream._readableState.ended === false;
    }
  };
});

// node_modules/ssh2/lib/client.js
var require_client = __commonJS(function(exports, module) {
  var {
    createHash,
    getHashes,
    randomFillSync
  } = __require("crypto");
  var { Socket } = __require("net");
  var { lookup: dnsLookup } = __require("dns");
  var EventEmitter = __require("events");
  var HASHES = getHashes();
  var {
    COMPAT,
    CHANNEL_EXTENDED_DATATYPE: { STDERR },
    CHANNEL_OPEN_FAILURE,
    DEFAULT_CIPHER,
    DEFAULT_COMPRESSION,
    DEFAULT_KEX,
    DEFAULT_MAC,
    DEFAULT_SERVER_HOST_KEY,
    DISCONNECT_REASON,
    DISCONNECT_REASON_BY_VALUE,
    SUPPORTED_CIPHER,
    SUPPORTED_COMPRESSION,
    SUPPORTED_KEX,
    SUPPORTED_MAC,
    SUPPORTED_SERVER_HOST_KEY
  } = require_constants();
  var { init: cryptoInit } = require_crypto();
  var Protocol = require_Protocol();
  var { parseKey } = require_keyParser();
  var { SFTP } = require_SFTP();
  var {
    bufferCopy,
    makeBufferParser,
    makeError,
    readUInt32BE,
    sigSSHToASN1,
    writeUInt32BE
  } = require_utils();
  var { AgentContext, createAgent, isAgent } = require_agent();
  var {
    Channel,
    MAX_WINDOW,
    PACKET_SIZE,
    windowAdjust,
    WINDOW_THRESHOLD
  } = require_Channel();
  var {
    ChannelManager,
    generateAlgorithmList,
    isWritable,
    onChannelOpenFailure,
    onCHANNEL_CLOSE
  } = require_utils2();
  var bufferParser = makeBufferParser();
  var sigParser = makeBufferParser();
  var RE_OPENSSH = /^OpenSSH_(?:(?![0-4])\d)|(?:\d{2,})/;
  var noop = (err) => {};

  class Client extends EventEmitter {
    constructor() {
      super();
      this.config = {
        host: undefined,
        port: undefined,
        localAddress: undefined,
        localPort: undefined,
        forceIPv4: undefined,
        forceIPv6: undefined,
        keepaliveCountMax: undefined,
        keepaliveInterval: undefined,
        readyTimeout: undefined,
        ident: undefined,
        username: undefined,
        password: undefined,
        privateKey: undefined,
        tryKeyboard: undefined,
        agent: undefined,
        allowAgentFwd: undefined,
        authHandler: undefined,
        hostHashAlgo: undefined,
        hostHashCb: undefined,
        strictVendor: undefined,
        debug: undefined
      };
      this._agent = undefined;
      this._readyTimeout = undefined;
      this._chanMgr = undefined;
      this._callbacks = undefined;
      this._forwarding = undefined;
      this._forwardingUnix = undefined;
      this._acceptX11 = undefined;
      this._agentFwdEnabled = undefined;
      this._remoteVer = undefined;
      this._protocol = undefined;
      this._sock = undefined;
      this._resetKA = undefined;
    }
    connect(cfg) {
      if (this._sock && isWritable(this._sock)) {
        this.once("close", () => {
          this.connect(cfg);
        });
        this.end();
        return this;
      }
      this.config.host = cfg.hostname || cfg.host || "localhost";
      this.config.port = cfg.port || 22;
      this.config.localAddress = typeof cfg.localAddress === "string" ? cfg.localAddress : undefined;
      this.config.localPort = typeof cfg.localPort === "string" || typeof cfg.localPort === "number" ? cfg.localPort : undefined;
      this.config.forceIPv4 = cfg.forceIPv4 || false;
      this.config.forceIPv6 = cfg.forceIPv6 || false;
      this.config.keepaliveCountMax = typeof cfg.keepaliveCountMax === "number" && cfg.keepaliveCountMax >= 0 ? cfg.keepaliveCountMax : 3;
      this.config.keepaliveInterval = typeof cfg.keepaliveInterval === "number" && cfg.keepaliveInterval > 0 ? cfg.keepaliveInterval : 0;
      this.config.readyTimeout = typeof cfg.readyTimeout === "number" && cfg.readyTimeout >= 0 ? cfg.readyTimeout : 20000;
      this.config.ident = typeof cfg.ident === "string" || Buffer.isBuffer(cfg.ident) ? cfg.ident : undefined;
      const algorithms = {
        kex: undefined,
        serverHostKey: undefined,
        cs: {
          cipher: undefined,
          mac: undefined,
          compress: undefined,
          lang: []
        },
        sc: undefined
      };
      let allOfferDefaults = true;
      if (typeof cfg.algorithms === "object" && cfg.algorithms !== null) {
        algorithms.kex = generateAlgorithmList(cfg.algorithms.kex, DEFAULT_KEX, SUPPORTED_KEX);
        if (algorithms.kex !== DEFAULT_KEX)
          allOfferDefaults = false;
        algorithms.serverHostKey = generateAlgorithmList(cfg.algorithms.serverHostKey, DEFAULT_SERVER_HOST_KEY, SUPPORTED_SERVER_HOST_KEY);
        if (algorithms.serverHostKey !== DEFAULT_SERVER_HOST_KEY)
          allOfferDefaults = false;
        algorithms.cs.cipher = generateAlgorithmList(cfg.algorithms.cipher, DEFAULT_CIPHER, SUPPORTED_CIPHER);
        if (algorithms.cs.cipher !== DEFAULT_CIPHER)
          allOfferDefaults = false;
        algorithms.cs.mac = generateAlgorithmList(cfg.algorithms.hmac, DEFAULT_MAC, SUPPORTED_MAC);
        if (algorithms.cs.mac !== DEFAULT_MAC)
          allOfferDefaults = false;
        algorithms.cs.compress = generateAlgorithmList(cfg.algorithms.compress, DEFAULT_COMPRESSION, SUPPORTED_COMPRESSION);
        if (algorithms.cs.compress !== DEFAULT_COMPRESSION)
          allOfferDefaults = false;
        if (!allOfferDefaults)
          algorithms.sc = algorithms.cs;
      }
      if (typeof cfg.username === "string")
        this.config.username = cfg.username;
      else if (typeof cfg.user === "string")
        this.config.username = cfg.user;
      else
        throw new Error("Invalid username");
      this.config.password = typeof cfg.password === "string" ? cfg.password : undefined;
      this.config.privateKey = typeof cfg.privateKey === "string" || Buffer.isBuffer(cfg.privateKey) ? cfg.privateKey : undefined;
      this.config.localHostname = typeof cfg.localHostname === "string" ? cfg.localHostname : undefined;
      this.config.localUsername = typeof cfg.localUsername === "string" ? cfg.localUsername : undefined;
      this.config.tryKeyboard = cfg.tryKeyboard === true;
      if (typeof cfg.agent === "string" && cfg.agent.length)
        this.config.agent = createAgent(cfg.agent);
      else if (isAgent(cfg.agent))
        this.config.agent = cfg.agent;
      else
        this.config.agent = undefined;
      this.config.allowAgentFwd = cfg.agentForward === true && this.config.agent !== undefined;
      let authHandler = this.config.authHandler = typeof cfg.authHandler === "function" || Array.isArray(cfg.authHandler) ? cfg.authHandler : undefined;
      this.config.strictVendor = typeof cfg.strictVendor === "boolean" ? cfg.strictVendor : true;
      const debug = this.config.debug = typeof cfg.debug === "function" ? cfg.debug : undefined;
      if (cfg.agentForward === true && !this.config.allowAgentFwd) {
        throw new Error("You must set a valid agent path to allow agent forwarding");
      }
      let callbacks = this._callbacks = [];
      this._chanMgr = new ChannelManager(this);
      this._forwarding = {};
      this._forwardingUnix = {};
      this._acceptX11 = 0;
      this._agentFwdEnabled = false;
      this._agent = this.config.agent ? this.config.agent : undefined;
      this._remoteVer = undefined;
      let privateKey;
      if (this.config.privateKey) {
        privateKey = parseKey(this.config.privateKey, cfg.passphrase);
        if (privateKey instanceof Error)
          throw new Error(`Cannot parse privateKey: ${privateKey.message}`);
        if (Array.isArray(privateKey)) {
          privateKey = privateKey[0];
        }
        if (privateKey.getPrivatePEM() === null) {
          throw new Error("privateKey value does not contain a (valid) private key");
        }
      }
      let hostVerifier;
      if (typeof cfg.hostVerifier === "function") {
        const hashCb = cfg.hostVerifier;
        let hashAlgo;
        if (HASHES.indexOf(cfg.hostHash) !== -1) {
          hashAlgo = cfg.hostHash;
        }
        hostVerifier = (key, verify) => {
          if (hashAlgo)
            key = createHash(hashAlgo).update(key).digest("hex");
          const ret = hashCb(key, verify);
          if (ret !== undefined)
            verify(ret);
        };
      }
      const sock = this._sock = cfg.sock || new Socket;
      let ready = false;
      let sawHeader = false;
      if (this._protocol)
        this._protocol.cleanup();
      const DEBUG_HANDLER = !debug ? undefined : (p, display, msg) => {
        debug(`Debug output from server: ${JSON.stringify(msg)}`);
      };
      let serverSigAlgs;
      const proto = this._protocol = new Protocol({
        ident: this.config.ident,
        offer: allOfferDefaults ? undefined : algorithms,
        onWrite: (data) => {
          if (isWritable(sock))
            sock.write(data);
        },
        onError: (err) => {
          if (err.level === "handshake")
            clearTimeout(this._readyTimeout);
          if (!proto._destruct)
            sock.removeAllListeners("data");
          this.emit("error", err);
          try {
            sock.end();
          } catch {}
        },
        onHeader: (header) => {
          sawHeader = true;
          this._remoteVer = header.versions.software;
          if (header.greeting)
            this.emit("greeting", header.greeting);
        },
        onHandshakeComplete: (negotiated) => {
          this.emit("handshake", negotiated);
          if (!ready) {
            ready = true;
            proto.service("ssh-userauth");
          }
        },
        debug,
        hostVerifier,
        messageHandlers: {
          DEBUG: DEBUG_HANDLER,
          DISCONNECT: (p, reason, desc) => {
            if (reason !== DISCONNECT_REASON.BY_APPLICATION) {
              if (!desc) {
                desc = DISCONNECT_REASON_BY_VALUE[reason];
                if (desc === undefined)
                  desc = `Unexpected disconnection reason: ${reason}`;
              }
              const err = new Error(desc);
              err.code = reason;
              this.emit("error", err);
            }
            sock.end();
          },
          SERVICE_ACCEPT: (p, name) => {
            if (name === "ssh-userauth")
              tryNextAuth();
          },
          EXT_INFO: (p, exts) => {
            if (serverSigAlgs === undefined) {
              for (const ext of exts) {
                if (ext.name === "server-sig-algs") {
                  serverSigAlgs = ext.algs;
                  return;
                }
              }
              serverSigAlgs = null;
            }
          },
          USERAUTH_BANNER: (p, msg) => {
            this.emit("banner", msg);
          },
          USERAUTH_SUCCESS: (p) => {
            resetKA();
            clearTimeout(this._readyTimeout);
            this.emit("ready");
          },
          USERAUTH_FAILURE: (p, authMethods, partialSuccess) => {
            if (curAuth.type === "agent" && partialSuccess) {
              curPartial = partialSuccess;
              curAuthsLeft = authMethods;
              return tryNextAuth();
            }
            if (curAuth.keyAlgos) {
              const oldKeyAlgo = curAuth.keyAlgos[0][0];
              if (debug)
                debug(`Client: ${curAuth.type} (${oldKeyAlgo}) auth failed`);
              curAuth.keyAlgos.shift();
              if (curAuth.keyAlgos.length) {
                const [keyAlgo, hashAlgo] = curAuth.keyAlgos[0];
                switch (curAuth.type) {
                  case "agent":
                    proto.authPK(curAuth.username, curAuth.agentCtx.currentKey(), keyAlgo);
                    return;
                  case "publickey":
                    proto.authPK(curAuth.username, curAuth.key, keyAlgo);
                    return;
                  case "hostbased":
                    proto.authHostbased(curAuth.username, curAuth.key, curAuth.localHostname, curAuth.localUsername, keyAlgo, (buf, cb) => {
                      const signature = curAuth.key.sign(buf, hashAlgo);
                      if (signature instanceof Error) {
                        signature.message = `Error while signing with key: ${signature.message}`;
                        signature.level = "client-authentication";
                        this.emit("error", signature);
                        return tryNextAuth();
                      }
                      cb(signature);
                    });
                    return;
                }
              } else {
                curAuth.keyAlgos = undefined;
              }
            }
            if (curAuth.type === "agent") {
              const pos = curAuth.agentCtx.pos();
              debug && debug(`Client: Agent key #${pos + 1} failed`);
              return tryNextAgentKey();
            }
            debug && debug(`Client: ${curAuth.type} auth failed`);
            curPartial = partialSuccess;
            curAuthsLeft = authMethods;
            tryNextAuth();
          },
          USERAUTH_PASSWD_CHANGEREQ: (p, prompt) => {
            if (curAuth.type === "password") {
              this.emit("change password", prompt, (newPassword) => {
                proto.authPassword(this.config.username, this.config.password, newPassword);
              });
            }
          },
          USERAUTH_PK_OK: (p) => {
            let keyAlgo;
            let hashAlgo;
            if (curAuth.keyAlgos)
              [keyAlgo, hashAlgo] = curAuth.keyAlgos[0];
            if (curAuth.type === "agent") {
              const key = curAuth.agentCtx.currentKey();
              proto.authPK(curAuth.username, key, keyAlgo, (buf, cb) => {
                const opts = { hash: hashAlgo };
                curAuth.agentCtx.sign(key, buf, opts, (err, signed) => {
                  if (err) {
                    err.level = "agent";
                    this.emit("error", err);
                  } else {
                    return cb(signed);
                  }
                  tryNextAgentKey();
                });
              });
            } else if (curAuth.type === "publickey") {
              proto.authPK(curAuth.username, curAuth.key, keyAlgo, (buf, cb) => {
                const signature = curAuth.key.sign(buf, hashAlgo);
                if (signature instanceof Error) {
                  signature.message = `Error signing data with key: ${signature.message}`;
                  signature.level = "client-authentication";
                  this.emit("error", signature);
                  return tryNextAuth();
                }
                cb(signature);
              });
            }
          },
          USERAUTH_INFO_REQUEST: (p, name, instructions, prompts) => {
            if (curAuth.type === "keyboard-interactive") {
              const nprompts = Array.isArray(prompts) ? prompts.length : 0;
              if (nprompts === 0) {
                debug && debug("Client: Sending automatic USERAUTH_INFO_RESPONSE");
                proto.authInfoRes();
                return;
              }
              curAuth.prompt(name, instructions, "", prompts, (answers) => {
                proto.authInfoRes(answers);
              });
            }
          },
          REQUEST_SUCCESS: (p, data) => {
            if (callbacks.length)
              callbacks.shift()(false, data);
          },
          REQUEST_FAILURE: (p) => {
            if (callbacks.length)
              callbacks.shift()(true);
          },
          GLOBAL_REQUEST: (p, name, wantReply, data) => {
            switch (name) {
              case "hostkeys-00@openssh.com":
                hostKeysProve(this, data, (err, keys) => {
                  if (err)
                    return;
                  this.emit("hostkeys", keys);
                });
                if (wantReply)
                  proto.requestSuccess();
                break;
              default:
                if (wantReply)
                  proto.requestFailure();
            }
          },
          CHANNEL_OPEN: (p, info) => {
            onCHANNEL_OPEN(this, info);
          },
          CHANNEL_OPEN_CONFIRMATION: (p, info) => {
            const channel = this._chanMgr.get(info.recipient);
            if (typeof channel !== "function")
              return;
            const isSFTP = channel.type === "sftp";
            const type = isSFTP ? "session" : channel.type;
            const chanInfo = {
              type,
              incoming: {
                id: info.recipient,
                window: MAX_WINDOW,
                packetSize: PACKET_SIZE,
                state: "open"
              },
              outgoing: {
                id: info.sender,
                window: info.window,
                packetSize: info.packetSize,
                state: "open"
              }
            };
            const instance = isSFTP ? new SFTP(this, chanInfo, { debug }) : new Channel(this, chanInfo);
            this._chanMgr.update(info.recipient, instance);
            channel(undefined, instance);
          },
          CHANNEL_OPEN_FAILURE: (p, recipient, reason, description) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "function")
              return;
            const info = { reason, description };
            onChannelOpenFailure(this, recipient, info, channel);
          },
          CHANNEL_DATA: (p, recipient, data) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.incoming.window === 0 || data.length > channel.incoming.window) {
              return;
            }
            channel.incoming.window -= data.length;
            if (channel.push(data) === false) {
              channel._waitChanDrain = true;
              return;
            }
            if (channel.incoming.window <= WINDOW_THRESHOLD)
              windowAdjust(channel);
          },
          CHANNEL_EXTENDED_DATA: (p, recipient, data, type) => {
            if (type !== STDERR)
              return;
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.incoming.window === 0 || data.length > channel.incoming.window) {
              return;
            }
            channel.incoming.window -= data.length;
            if (!channel.stderr.push(data)) {
              channel._waitChanDrain = true;
              return;
            }
            if (channel.incoming.window <= WINDOW_THRESHOLD)
              windowAdjust(channel);
          },
          CHANNEL_WINDOW_ADJUST: (p, recipient, amount) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            channel.outgoing.window += amount;
            if (channel._waitWindow) {
              channel._waitWindow = false;
              if (channel._chunk) {
                channel._write(channel._chunk, null, channel._chunkcb);
              } else if (channel._chunkcb) {
                channel._chunkcb();
              } else if (channel._chunkErr) {
                channel.stderr._write(channel._chunkErr, null, channel._chunkcbErr);
              } else if (channel._chunkcbErr) {
                channel._chunkcbErr();
              }
            }
          },
          CHANNEL_SUCCESS: (p, recipient) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            this._resetKA();
            if (channel._callbacks.length)
              channel._callbacks.shift()(false);
          },
          CHANNEL_FAILURE: (p, recipient) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            this._resetKA();
            if (channel._callbacks.length)
              channel._callbacks.shift()(true);
          },
          CHANNEL_REQUEST: (p, recipient, type, wantReply, data) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            const exit = channel._exit;
            if (exit.code !== undefined)
              return;
            switch (type) {
              case "exit-status":
                channel.emit("exit", exit.code = data);
                return;
              case "exit-signal":
                channel.emit("exit", exit.code = null, exit.signal = `SIG${data.signal}`, exit.dump = data.coreDumped, exit.desc = data.errorMessage);
                return;
            }
            if (wantReply)
              p.channelFailure(channel.outgoing.id);
          },
          CHANNEL_EOF: (p, recipient) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.incoming.state !== "open")
              return;
            channel.incoming.state = "eof";
            if (channel.readable)
              channel.push(null);
            if (channel.stderr.readable)
              channel.stderr.push(null);
          },
          CHANNEL_CLOSE: (p, recipient) => {
            onCHANNEL_CLOSE(this, recipient, this._chanMgr.get(recipient));
          }
        }
      });
      sock.pause();
      const kainterval = this.config.keepaliveInterval;
      const kacountmax = this.config.keepaliveCountMax;
      let kacount = 0;
      let katimer;
      const sendKA = () => {
        if (++kacount > kacountmax) {
          clearInterval(katimer);
          if (sock.readable) {
            const err = new Error("Keepalive timeout");
            err.level = "client-timeout";
            this.emit("error", err);
            sock.destroy();
          }
          return;
        }
        if (isWritable(sock)) {
          callbacks.push(resetKA);
          proto.ping();
        } else {
          clearInterval(katimer);
        }
      };
      function resetKA() {
        if (kainterval > 0) {
          kacount = 0;
          clearInterval(katimer);
          if (isWritable(sock))
            katimer = setInterval(sendKA, kainterval);
        }
      }
      this._resetKA = resetKA;
      const onDone = (() => {
        let called = false;
        return () => {
          if (called)
            return;
          called = true;
          if (wasConnected && !sawHeader) {
            const err = makeError("Connection lost before handshake", "protocol", true);
            this.emit("error", err);
          }
        };
      })();
      const onConnect = (() => {
        let called = false;
        return () => {
          if (called)
            return;
          called = true;
          wasConnected = true;
          debug && debug("Socket connected");
          this.emit("connect");
          cryptoInit.then(() => {
            proto.start();
            sock.on("data", (data) => {
              try {
                proto.parse(data, 0, data.length);
              } catch (ex) {
                this.emit("error", ex);
                try {
                  if (isWritable(sock))
                    sock.end();
                } catch {}
              }
            });
            if (sock.stderr && typeof sock.stderr.resume === "function")
              sock.stderr.resume();
            sock.resume();
          }).catch((err) => {
            this.emit("error", err);
            try {
              if (isWritable(sock))
                sock.end();
            } catch {}
          });
        };
      })();
      let wasConnected = false;
      sock.on("connect", onConnect).on("timeout", () => {
        this.emit("timeout");
      }).on("error", (err) => {
        debug && debug(`Socket error: ${err.message}`);
        clearTimeout(this._readyTimeout);
        err.level = "client-socket";
        this.emit("error", err);
      }).on("end", () => {
        debug && debug("Socket ended");
        onDone();
        proto.cleanup();
        clearTimeout(this._readyTimeout);
        clearInterval(katimer);
        this.emit("end");
      }).on("close", () => {
        debug && debug("Socket closed");
        onDone();
        proto.cleanup();
        clearTimeout(this._readyTimeout);
        clearInterval(katimer);
        this.emit("close");
        const callbacks_ = callbacks;
        callbacks = this._callbacks = [];
        const err = new Error("No response from server");
        for (let i = 0;i < callbacks_.length; ++i)
          callbacks_[i](err);
        this._chanMgr.cleanup(err);
      });
      let curAuth;
      let curPartial = null;
      let curAuthsLeft = null;
      const authsAllowed = ["none"];
      if (this.config.password !== undefined)
        authsAllowed.push("password");
      if (privateKey !== undefined)
        authsAllowed.push("publickey");
      if (this._agent !== undefined)
        authsAllowed.push("agent");
      if (this.config.tryKeyboard)
        authsAllowed.push("keyboard-interactive");
      if (privateKey !== undefined && this.config.localHostname !== undefined && this.config.localUsername !== undefined) {
        authsAllowed.push("hostbased");
      }
      if (Array.isArray(authHandler))
        authHandler = makeSimpleAuthHandler(authHandler);
      else if (typeof authHandler !== "function")
        authHandler = makeSimpleAuthHandler(authsAllowed);
      let hasSentAuth = false;
      const doNextAuth = (nextAuth) => {
        if (hasSentAuth)
          return;
        hasSentAuth = true;
        if (nextAuth === false) {
          const err = new Error("All configured authentication methods failed");
          err.level = "client-authentication";
          this.emit("error", err);
          this.end();
          return;
        }
        if (typeof nextAuth === "string") {
          const type = nextAuth;
          if (authsAllowed.indexOf(type) === -1)
            return skipAuth(`Authentication method not allowed: ${type}`);
          const username = this.config.username;
          switch (type) {
            case "password":
              nextAuth = { type, username, password: this.config.password };
              break;
            case "publickey":
              nextAuth = { type, username, key: privateKey };
              break;
            case "hostbased":
              nextAuth = {
                type,
                username,
                key: privateKey,
                localHostname: this.config.localHostname,
                localUsername: this.config.localUsername
              };
              break;
            case "agent":
              nextAuth = {
                type,
                username,
                agentCtx: new AgentContext(this._agent)
              };
              break;
            case "keyboard-interactive":
              nextAuth = {
                type,
                username,
                prompt: (...args) => this.emit("keyboard-interactive", ...args)
              };
              break;
            case "none":
              nextAuth = { type, username };
              break;
            default:
              return skipAuth(`Skipping unsupported authentication method: ${nextAuth}`);
          }
        } else if (typeof nextAuth !== "object" || nextAuth === null) {
          return skipAuth(`Skipping invalid authentication attempt: ${nextAuth}`);
        } else {
          const username = nextAuth.username;
          if (typeof username !== "string") {
            return skipAuth(`Skipping invalid authentication attempt: ${nextAuth}`);
          }
          const type = nextAuth.type;
          switch (type) {
            case "password": {
              const { password } = nextAuth;
              if (typeof password !== "string" && !Buffer.isBuffer(password))
                return skipAuth("Skipping invalid password auth attempt");
              nextAuth = { type, username, password };
              break;
            }
            case "publickey": {
              const key = parseKey(nextAuth.key, nextAuth.passphrase);
              if (key instanceof Error)
                return skipAuth("Skipping invalid key auth attempt");
              if (!key.isPrivateKey())
                return skipAuth("Skipping non-private key");
              nextAuth = { type, username, key };
              break;
            }
            case "hostbased": {
              const { localHostname, localUsername } = nextAuth;
              const key = parseKey(nextAuth.key, nextAuth.passphrase);
              if (key instanceof Error || typeof localHostname !== "string" || typeof localUsername !== "string") {
                return skipAuth("Skipping invalid hostbased auth attempt");
              }
              if (!key.isPrivateKey())
                return skipAuth("Skipping non-private key");
              nextAuth = { type, username, key, localHostname, localUsername };
              break;
            }
            case "agent": {
              let agent = nextAuth.agent;
              if (typeof agent === "string" && agent.length) {
                agent = createAgent(agent);
              } else if (!isAgent(agent)) {
                return skipAuth(`Skipping invalid agent: ${nextAuth.agent}`);
              }
              nextAuth = { type, username, agentCtx: new AgentContext(agent) };
              break;
            }
            case "keyboard-interactive": {
              const { prompt } = nextAuth;
              if (typeof prompt !== "function") {
                return skipAuth("Skipping invalid keyboard-interactive auth attempt");
              }
              nextAuth = { type, username, prompt };
              break;
            }
            case "none":
              nextAuth = { type, username };
              break;
            default:
              return skipAuth(`Skipping unsupported authentication method: ${nextAuth}`);
          }
        }
        curAuth = nextAuth;
        try {
          const username = curAuth.username;
          switch (curAuth.type) {
            case "password":
              proto.authPassword(username, curAuth.password);
              break;
            case "publickey": {
              let keyAlgo;
              curAuth.keyAlgos = getKeyAlgos(this, curAuth.key, serverSigAlgs);
              if (curAuth.keyAlgos) {
                if (curAuth.keyAlgos.length) {
                  keyAlgo = curAuth.keyAlgos[0][0];
                } else {
                  return skipAuth("Skipping key authentication (no mutual hash algorithm)");
                }
              }
              proto.authPK(username, curAuth.key, keyAlgo);
              break;
            }
            case "hostbased": {
              let keyAlgo;
              let hashAlgo;
              curAuth.keyAlgos = getKeyAlgos(this, curAuth.key, serverSigAlgs);
              if (curAuth.keyAlgos) {
                if (curAuth.keyAlgos.length) {
                  [keyAlgo, hashAlgo] = curAuth.keyAlgos[0];
                } else {
                  return skipAuth("Skipping hostbased authentication (no mutual hash algorithm)");
                }
              }
              proto.authHostbased(username, curAuth.key, curAuth.localHostname, curAuth.localUsername, keyAlgo, (buf, cb) => {
                const signature = curAuth.key.sign(buf, hashAlgo);
                if (signature instanceof Error) {
                  signature.message = `Error while signing with key: ${signature.message}`;
                  signature.level = "client-authentication";
                  this.emit("error", signature);
                  return tryNextAuth();
                }
                cb(signature);
              });
              break;
            }
            case "agent":
              curAuth.agentCtx.init((err) => {
                if (err) {
                  err.level = "agent";
                  this.emit("error", err);
                  return tryNextAuth();
                }
                tryNextAgentKey();
              });
              break;
            case "keyboard-interactive":
              proto.authKeyboard(username);
              break;
            case "none":
              proto.authNone(username);
              break;
          }
        } finally {
          hasSentAuth = false;
        }
      };
      function skipAuth(msg) {
        debug && debug(msg);
        process.nextTick(tryNextAuth);
      }
      function tryNextAuth() {
        hasSentAuth = false;
        const auth = authHandler(curAuthsLeft, curPartial, doNextAuth);
        if (hasSentAuth || auth === undefined)
          return;
        doNextAuth(auth);
      }
      const tryNextAgentKey = () => {
        if (curAuth.type === "agent") {
          const key = curAuth.agentCtx.nextKey();
          if (key === false) {
            debug && debug("Agent: No more keys left to try");
            debug && debug("Client: agent auth failed");
            tryNextAuth();
          } else {
            const pos = curAuth.agentCtx.pos();
            let keyAlgo;
            curAuth.keyAlgos = getKeyAlgos(this, key, serverSigAlgs);
            if (curAuth.keyAlgos) {
              if (curAuth.keyAlgos.length) {
                keyAlgo = curAuth.keyAlgos[0][0];
              } else {
                debug && debug(`Agent: Skipping key #${pos + 1} (no mutual hash algorithm)`);
                tryNextAgentKey();
                return;
              }
            }
            debug && debug(`Agent: Trying key #${pos + 1}`);
            proto.authPK(curAuth.username, key, keyAlgo);
          }
        }
      };
      const startTimeout = () => {
        if (this.config.readyTimeout > 0) {
          this._readyTimeout = setTimeout(() => {
            const err = new Error("Timed out while waiting for handshake");
            err.level = "client-timeout";
            this.emit("error", err);
            sock.destroy();
          }, this.config.readyTimeout);
        }
      };
      if (!cfg.sock) {
        let host = this.config.host;
        const forceIPv4 = this.config.forceIPv4;
        const forceIPv6 = this.config.forceIPv6;
        debug && debug(`Client: Trying ${host} on port ${this.config.port} ...`);
        const doConnect = () => {
          startTimeout();
          sock.connect({
            host,
            port: this.config.port,
            localAddress: this.config.localAddress,
            localPort: this.config.localPort
          });
          sock.setMaxListeners(0);
          sock.setTimeout(typeof cfg.timeout === "number" ? cfg.timeout : 0);
        };
        if (!forceIPv4 && !forceIPv6 || forceIPv4 && forceIPv6) {
          doConnect();
        } else {
          dnsLookup(host, forceIPv4 ? 4 : 6, (err, address, family) => {
            if (err) {
              const type = forceIPv4 ? "IPv4" : "IPv6";
              const error = new Error(`Error while looking up ${type} address for '${host}': ${err}`);
              clearTimeout(this._readyTimeout);
              error.level = "client-dns";
              this.emit("error", error);
              this.emit("close");
              return;
            }
            host = address;
            doConnect();
          });
        }
      } else {
        startTimeout();
        if (typeof sock.connecting === "boolean") {
          if (!sock.connecting) {
            onConnect();
          }
        } else {
          onConnect();
        }
      }
      return this;
    }
    end() {
      if (this._sock && isWritable(this._sock)) {
        this._protocol.disconnect(DISCONNECT_REASON.BY_APPLICATION);
        this._sock.end();
      }
      return this;
    }
    destroy() {
      this._sock && isWritable(this._sock) && this._sock.destroy();
      return this;
    }
    exec(cmd, opts, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      if (typeof opts === "function") {
        cb = opts;
        opts = {};
      }
      const extraOpts = { allowHalfOpen: opts.allowHalfOpen !== false };
      openChannel(this, "session", extraOpts, (err, chan) => {
        if (err) {
          cb(err);
          return;
        }
        const todo = [];
        function reqCb(err) {
          if (err) {
            chan.close();
            cb(err);
            return;
          }
          if (todo.length)
            todo.shift()();
        }
        if (this.config.allowAgentFwd === true || opts && opts.agentForward === true && this._agent !== undefined) {
          todo.push(() => reqAgentFwd(chan, reqCb));
        }
        if (typeof opts === "object" && opts !== null) {
          if (typeof opts.env === "object" && opts.env !== null)
            todo.push(() => reqEnv(chan, opts.env, reqCb));
          if (typeof opts.pty === "object" && opts.pty !== null || opts.pty === true) {
            todo.push(() => reqPty(chan, opts.pty, reqCb));
          }
          if (typeof opts.x11 === "object" && opts.x11 !== null || typeof opts.x11 === "number" || opts.x11 === true) {
            todo.push(() => reqX11(chan, opts.x11, reqCb));
          }
        }
        todo.push(() => reqExec(chan, cmd, opts, cb));
        todo.shift()();
      });
      return this;
    }
    shell(wndopts, opts, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      if (typeof wndopts === "function") {
        cb = wndopts;
        wndopts = opts = undefined;
      } else if (typeof opts === "function") {
        cb = opts;
        opts = undefined;
      }
      if (wndopts && (wndopts.x11 !== undefined || wndopts.env !== undefined)) {
        opts = wndopts;
        wndopts = undefined;
      }
      openChannel(this, "session", (err, chan) => {
        if (err) {
          cb(err);
          return;
        }
        const todo = [];
        function reqCb(err) {
          if (err) {
            chan.close();
            cb(err);
            return;
          }
          if (todo.length)
            todo.shift()();
        }
        if (this.config.allowAgentFwd === true || opts && opts.agentForward === true && this._agent !== undefined) {
          todo.push(() => reqAgentFwd(chan, reqCb));
        }
        if (wndopts !== false)
          todo.push(() => reqPty(chan, wndopts, reqCb));
        if (typeof opts === "object" && opts !== null) {
          if (typeof opts.env === "object" && opts.env !== null)
            todo.push(() => reqEnv(chan, opts.env, reqCb));
          if (typeof opts.x11 === "object" && opts.x11 !== null || typeof opts.x11 === "number" || opts.x11 === true) {
            todo.push(() => reqX11(chan, opts.x11, reqCb));
          }
        }
        todo.push(() => reqShell(chan, cb));
        todo.shift()();
      });
      return this;
    }
    subsys(name, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      openChannel(this, "session", (err, chan) => {
        if (err) {
          cb(err);
          return;
        }
        reqSubsystem(chan, name, (err, stream) => {
          if (err) {
            cb(err);
            return;
          }
          cb(undefined, stream);
        });
      });
      return this;
    }
    forwardIn(bindAddr, bindPort, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      const wantReply = typeof cb === "function";
      if (wantReply) {
        this._callbacks.push((had_err, data) => {
          if (had_err) {
            cb(had_err !== true ? had_err : new Error(`Unable to bind to ${bindAddr}:${bindPort}`));
            return;
          }
          let realPort = bindPort;
          if (bindPort === 0 && data && data.length >= 4) {
            realPort = readUInt32BE(data, 0);
            if (!(this._protocol._compatFlags & COMPAT.DYN_RPORT_BUG))
              bindPort = realPort;
          }
          this._forwarding[`${bindAddr}:${bindPort}`] = realPort;
          cb(undefined, realPort);
        });
      }
      this._protocol.tcpipForward(bindAddr, bindPort, wantReply);
      return this;
    }
    unforwardIn(bindAddr, bindPort, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      const wantReply = typeof cb === "function";
      if (wantReply) {
        this._callbacks.push((had_err) => {
          if (had_err) {
            cb(had_err !== true ? had_err : new Error(`Unable to unbind from ${bindAddr}:${bindPort}`));
            return;
          }
          delete this._forwarding[`${bindAddr}:${bindPort}`];
          cb();
        });
      }
      this._protocol.cancelTcpipForward(bindAddr, bindPort, wantReply);
      return this;
    }
    forwardOut(srcIP, srcPort, dstIP, dstPort, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      const cfg = {
        srcIP,
        srcPort,
        dstIP,
        dstPort
      };
      if (typeof cb !== "function")
        cb = noop;
      openChannel(this, "direct-tcpip", cfg, cb);
      return this;
    }
    openssh_noMoreSessions(cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      const wantReply = typeof cb === "function";
      if (!this.config.strictVendor || this.config.strictVendor && RE_OPENSSH.test(this._remoteVer)) {
        if (wantReply) {
          this._callbacks.push((had_err) => {
            if (had_err) {
              cb(had_err !== true ? had_err : new Error("Unable to disable future sessions"));
              return;
            }
            cb();
          });
        }
        this._protocol.openssh_noMoreSessions(wantReply);
        return this;
      }
      if (!wantReply)
        return this;
      process.nextTick(cb, new Error("strictVendor enabled and server is not OpenSSH or compatible version"));
      return this;
    }
    openssh_forwardInStreamLocal(socketPath, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      const wantReply = typeof cb === "function";
      if (!this.config.strictVendor || this.config.strictVendor && RE_OPENSSH.test(this._remoteVer)) {
        if (wantReply) {
          this._callbacks.push((had_err) => {
            if (had_err) {
              cb(had_err !== true ? had_err : new Error(`Unable to bind to ${socketPath}`));
              return;
            }
            this._forwardingUnix[socketPath] = true;
            cb();
          });
        }
        this._protocol.openssh_streamLocalForward(socketPath, wantReply);
        return this;
      }
      if (!wantReply)
        return this;
      process.nextTick(cb, new Error("strictVendor enabled and server is not OpenSSH or compatible version"));
      return this;
    }
    openssh_unforwardInStreamLocal(socketPath, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      const wantReply = typeof cb === "function";
      if (!this.config.strictVendor || this.config.strictVendor && RE_OPENSSH.test(this._remoteVer)) {
        if (wantReply) {
          this._callbacks.push((had_err) => {
            if (had_err) {
              cb(had_err !== true ? had_err : new Error(`Unable to unbind from ${socketPath}`));
              return;
            }
            delete this._forwardingUnix[socketPath];
            cb();
          });
        }
        this._protocol.openssh_cancelStreamLocalForward(socketPath, wantReply);
        return this;
      }
      if (!wantReply)
        return this;
      process.nextTick(cb, new Error("strictVendor enabled and server is not OpenSSH or compatible version"));
      return this;
    }
    openssh_forwardOutStreamLocal(socketPath, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      if (typeof cb !== "function")
        cb = noop;
      if (!this.config.strictVendor || this.config.strictVendor && RE_OPENSSH.test(this._remoteVer)) {
        openChannel(this, "direct-streamlocal@openssh.com", { socketPath }, cb);
        return this;
      }
      process.nextTick(cb, new Error("strictVendor enabled and server is not OpenSSH or compatible version"));
      return this;
    }
    sftp(env, cb) {
      if (!this._sock || !isWritable(this._sock))
        throw new Error("Not connected");
      if (typeof env === "function") {
        cb = env;
        env = undefined;
      }
      openChannel(this, "sftp", (err, sftp) => {
        if (err) {
          cb(err);
          return;
        }
        const reqSubsystemCb = (err, sftp_) => {
          if (err) {
            cb(err);
            return;
          }
          function removeListeners() {
            sftp.removeListener("ready", onReady);
            sftp.removeListener("error", onError);
            sftp.removeListener("exit", onExit);
            sftp.removeListener("close", onExit);
          }
          function onReady() {
            removeListeners();
            cb(undefined, sftp);
          }
          function onError(err) {
            removeListeners();
            cb(err);
          }
          function onExit(code, signal) {
            removeListeners();
            let msg;
            if (typeof code === "number")
              msg = `Received exit code ${code} while establishing SFTP session`;
            else if (signal !== undefined)
              msg = `Received signal ${signal} while establishing SFTP session`;
            else
              msg = "Received unexpected SFTP session termination";
            const err = new Error(msg);
            err.code = code;
            err.signal = signal;
            cb(err);
          }
          sftp.on("ready", onReady).on("error", onError).on("exit", onExit).on("close", onExit);
          sftp._init();
        };
        if (typeof env === "object" && env !== null) {
          reqEnv(sftp, env, (err) => {
            if (err) {
              cb(err);
              return;
            }
            reqSubsystem(sftp, "sftp", reqSubsystemCb);
          });
        } else {
          reqSubsystem(sftp, "sftp", reqSubsystemCb);
        }
      });
      return this;
    }
    setNoDelay(noDelay) {
      if (this._sock && typeof this._sock.setNoDelay === "function")
        this._sock.setNoDelay(noDelay);
      return this;
    }
  }
  function openChannel(self2, type, opts, cb) {
    const initWindow = MAX_WINDOW;
    const maxPacket = PACKET_SIZE;
    if (typeof opts === "function") {
      cb = opts;
      opts = {};
    }
    const wrapper = (err, stream) => {
      cb(err, stream);
    };
    wrapper.type = type;
    const localChan = self2._chanMgr.add(wrapper);
    if (localChan === -1) {
      cb(new Error("No free channels available"));
      return;
    }
    switch (type) {
      case "session":
      case "sftp":
        self2._protocol.session(localChan, initWindow, maxPacket);
        break;
      case "direct-tcpip":
        self2._protocol.directTcpip(localChan, initWindow, maxPacket, opts);
        break;
      case "direct-streamlocal@openssh.com":
        self2._protocol.openssh_directStreamLocal(localChan, initWindow, maxPacket, opts);
        break;
      default:
        throw new Error(`Unsupported channel type: ${type}`);
    }
  }
  function reqX11(chan, screen, cb) {
    const cfg = {
      single: false,
      protocol: "MIT-MAGIC-COOKIE-1",
      cookie: undefined,
      screen: 0
    };
    if (typeof screen === "function") {
      cb = screen;
    } else if (typeof screen === "number") {
      cfg.screen = screen;
    } else if (typeof screen === "object" && screen !== null) {
      if (typeof screen.single === "boolean")
        cfg.single = screen.single;
      if (typeof screen.screen === "number")
        cfg.screen = screen.screen;
      if (typeof screen.protocol === "string")
        cfg.protocol = screen.protocol;
      if (typeof screen.cookie === "string")
        cfg.cookie = screen.cookie;
      else if (Buffer.isBuffer(screen.cookie))
        cfg.cookie = screen.cookie.hexSlice(0, screen.cookie.length);
    }
    if (cfg.cookie === undefined)
      cfg.cookie = randomCookie();
    const wantReply = typeof cb === "function";
    if (chan.outgoing.state !== "open") {
      if (wantReply)
        cb(new Error("Channel is not open"));
      return;
    }
    if (wantReply) {
      chan._callbacks.push((had_err) => {
        if (had_err) {
          cb(had_err !== true ? had_err : new Error("Unable to request X11"));
          return;
        }
        chan._hasX11 = true;
        ++chan._client._acceptX11;
        chan.once("close", () => {
          if (chan._client._acceptX11)
            --chan._client._acceptX11;
        });
        cb();
      });
    }
    chan._client._protocol.x11Forward(chan.outgoing.id, cfg, wantReply);
  }
  function reqPty(chan, opts, cb) {
    let rows = 24;
    let cols = 80;
    let width = 640;
    let height = 480;
    let term = "vt100";
    let modes = null;
    if (typeof opts === "function") {
      cb = opts;
    } else if (typeof opts === "object" && opts !== null) {
      if (typeof opts.rows === "number")
        rows = opts.rows;
      if (typeof opts.cols === "number")
        cols = opts.cols;
      if (typeof opts.width === "number")
        width = opts.width;
      if (typeof opts.height === "number")
        height = opts.height;
      if (typeof opts.term === "string")
        term = opts.term;
      if (typeof opts.modes === "object")
        modes = opts.modes;
    }
    const wantReply = typeof cb === "function";
    if (chan.outgoing.state !== "open") {
      if (wantReply)
        cb(new Error("Channel is not open"));
      return;
    }
    if (wantReply) {
      chan._callbacks.push((had_err) => {
        if (had_err) {
          cb(had_err !== true ? had_err : new Error("Unable to request a pseudo-terminal"));
          return;
        }
        cb();
      });
    }
    chan._client._protocol.pty(chan.outgoing.id, rows, cols, height, width, term, modes, wantReply);
  }
  function reqAgentFwd(chan, cb) {
    const wantReply = typeof cb === "function";
    if (chan.outgoing.state !== "open") {
      wantReply && cb(new Error("Channel is not open"));
      return;
    }
    if (chan._client._agentFwdEnabled) {
      wantReply && cb(false);
      return;
    }
    chan._client._agentFwdEnabled = true;
    chan._callbacks.push((had_err) => {
      if (had_err) {
        chan._client._agentFwdEnabled = false;
        if (wantReply) {
          cb(had_err !== true ? had_err : new Error("Unable to request agent forwarding"));
        }
        return;
      }
      if (wantReply)
        cb();
    });
    chan._client._protocol.openssh_agentForward(chan.outgoing.id, true);
  }
  function reqShell(chan, cb) {
    if (chan.outgoing.state !== "open") {
      cb(new Error("Channel is not open"));
      return;
    }
    chan._callbacks.push((had_err) => {
      if (had_err) {
        cb(had_err !== true ? had_err : new Error("Unable to open shell"));
        return;
      }
      chan.subtype = "shell";
      cb(undefined, chan);
    });
    chan._client._protocol.shell(chan.outgoing.id, true);
  }
  function reqExec(chan, cmd, opts, cb) {
    if (chan.outgoing.state !== "open") {
      cb(new Error("Channel is not open"));
      return;
    }
    chan._callbacks.push((had_err) => {
      if (had_err) {
        cb(had_err !== true ? had_err : new Error("Unable to exec"));
        return;
      }
      chan.subtype = "exec";
      chan.allowHalfOpen = opts.allowHalfOpen !== false;
      cb(undefined, chan);
    });
    chan._client._protocol.exec(chan.outgoing.id, cmd, true);
  }
  function reqEnv(chan, env, cb) {
    const wantReply = typeof cb === "function";
    if (chan.outgoing.state !== "open") {
      if (wantReply)
        cb(new Error("Channel is not open"));
      return;
    }
    if (wantReply) {
      chan._callbacks.push((had_err) => {
        if (had_err) {
          cb(had_err !== true ? had_err : new Error("Unable to set environment"));
          return;
        }
        cb();
      });
    }
    const keys = Object.keys(env || {});
    for (let i = 0;i < keys.length; ++i) {
      const key = keys[i];
      const val = env[key];
      chan._client._protocol.env(chan.outgoing.id, key, val, wantReply);
    }
  }
  function reqSubsystem(chan, name, cb) {
    if (chan.outgoing.state !== "open") {
      cb(new Error("Channel is not open"));
      return;
    }
    chan._callbacks.push((had_err) => {
      if (had_err) {
        cb(had_err !== true ? had_err : new Error(`Unable to start subsystem: ${name}`));
        return;
      }
      chan.subtype = "subsystem";
      cb(undefined, chan);
    });
    chan._client._protocol.subsystem(chan.outgoing.id, name, true);
  }
  function onCHANNEL_OPEN(self2, info) {
    let localChan = -1;
    let reason;
    const accept = () => {
      const chanInfo = {
        type: info.type,
        incoming: {
          id: localChan,
          window: MAX_WINDOW,
          packetSize: PACKET_SIZE,
          state: "open"
        },
        outgoing: {
          id: info.sender,
          window: info.window,
          packetSize: info.packetSize,
          state: "open"
        }
      };
      const stream = new Channel(self2, chanInfo);
      self2._chanMgr.update(localChan, stream);
      self2._protocol.channelOpenConfirm(info.sender, localChan, MAX_WINDOW, PACKET_SIZE);
      return stream;
    };
    const reject = () => {
      if (reason === undefined) {
        if (localChan === -1)
          reason = CHANNEL_OPEN_FAILURE.RESOURCE_SHORTAGE;
        else
          reason = CHANNEL_OPEN_FAILURE.CONNECT_FAILED;
      }
      if (localChan !== -1)
        self2._chanMgr.remove(localChan);
      self2._protocol.channelOpenFail(info.sender, reason, "");
    };
    const reserveChannel = () => {
      localChan = self2._chanMgr.add();
      if (localChan === -1) {
        reason = CHANNEL_OPEN_FAILURE.RESOURCE_SHORTAGE;
        if (self2.config.debug) {
          self2.config.debug("Client: Automatic rejection of incoming channel open: " + "no channels available");
        }
      }
      return localChan !== -1;
    };
    const data = info.data;
    switch (info.type) {
      case "forwarded-tcpip": {
        const val = self2._forwarding[`${data.destIP}:${data.destPort}`];
        if (val !== undefined && reserveChannel()) {
          if (data.destPort === 0)
            data.destPort = val;
          self2.emit("tcp connection", data, accept, reject);
          return;
        }
        break;
      }
      case "forwarded-streamlocal@openssh.com":
        if (self2._forwardingUnix[data.socketPath] !== undefined && reserveChannel()) {
          self2.emit("unix connection", data, accept, reject);
          return;
        }
        break;
      case "auth-agent@openssh.com":
        if (self2._agentFwdEnabled && typeof self2._agent.getStream === "function" && reserveChannel()) {
          self2._agent.getStream((err, stream) => {
            if (err)
              return reject();
            const upstream = accept();
            upstream.pipe(stream).pipe(upstream);
          });
          return;
        }
        break;
      case "x11":
        if (self2._acceptX11 !== 0 && reserveChannel()) {
          self2.emit("x11", data, accept, reject);
          return;
        }
        break;
      default:
        reason = CHANNEL_OPEN_FAILURE.UNKNOWN_CHANNEL_TYPE;
        if (self2.config.debug) {
          self2.config.debug("Client: Automatic rejection of unsupported incoming channel open " + `type: ${info.type}`);
        }
    }
    if (reason === undefined) {
      reason = CHANNEL_OPEN_FAILURE.ADMINISTRATIVELY_PROHIBITED;
      if (self2.config.debug) {
        self2.config.debug("Client: Automatic rejection of unexpected incoming channel open for: " + info.type);
      }
    }
    reject();
  }
  var randomCookie = (() => {
    const buffer = Buffer.allocUnsafe(16);
    return () => {
      randomFillSync(buffer, 0, 16);
      return buffer.hexSlice(0, 16);
    };
  })();
  function makeSimpleAuthHandler(authList) {
    if (!Array.isArray(authList))
      throw new Error("authList must be an array");
    let a = 0;
    return (authsLeft, partialSuccess, cb) => {
      if (a === authList.length)
        return false;
      return authList[a++];
    };
  }
  function hostKeysProve(client, keys, cb) {
    if (!client._sock || !isWritable(client._sock))
      return;
    if (typeof cb !== "function")
      cb = noop;
    if (!Array.isArray(keys))
      throw new TypeError("Invalid keys argument type");
    if (!client.config.strictVendor || client.config.strictVendor && RE_OPENSSH.test(client._remoteVer)) {
      const proveKeys = [];
      const validKeys = [];
      const curHostKey = client._protocol._kex._hostKey;
      let curHostKeyParsed;
      next_host_key:
        for (const key of keys) {
          const parsed = parseKey(key);
          if (parsed instanceof Error)
            continue;
          for (const existing of validKeys) {
            if (parsed.equals(existing))
              continue next_host_key;
          }
          validKeys.push(parsed);
          if (curHostKey && curHostKey.equals(parsed.getPublicSSH())) {
            curHostKeyParsed = parsed;
            continue;
          }
          proveKeys.push(parsed);
        }
      if (proveKeys.length === 0) {
        process.nextTick(cb, null, validKeys);
        return;
      }
      client._callbacks.push((had_err, data) => {
        if (had_err) {
          cb(had_err !== true ? had_err : new Error("Server failed to prove supplied keys"));
          return;
        }
        const ret = [];
        let keyIdx = 0;
        bufferParser.init(data, 0);
        while (bufferParser.avail()) {
          if (keyIdx === proveKeys.length)
            break;
          const key = proveKeys[keyIdx++];
          const keyPublic = key.getPublicSSH();
          const sigEntry = bufferParser.readString();
          sigParser.init(sigEntry, 0);
          const type = sigParser.readString(true);
          let value = sigParser.readString();
          let algo;
          if (type !== key.type) {
            if (key.type === "ssh-rsa") {
              switch (type) {
                case "rsa-sha2-256":
                  algo = "sha256";
                  break;
                case "rsa-sha2-512":
                  algo = "sha512";
                  break;
                default:
                  continue;
              }
            } else {
              continue;
            }
          }
          const sessionID = client._protocol._kex.sessionID;
          const verifyData = Buffer.allocUnsafe(4 + 29 + 4 + sessionID.length + 4 + keyPublic.length);
          let p = 0;
          writeUInt32BE(verifyData, 29, p);
          verifyData.utf8Write("hostkeys-prove-00@openssh.com", p += 4, 29);
          writeUInt32BE(verifyData, sessionID.length, p += 29);
          bufferCopy(sessionID, verifyData, 0, sessionID.length, p += 4);
          writeUInt32BE(verifyData, keyPublic.length, p += sessionID.length);
          bufferCopy(keyPublic, verifyData, 0, keyPublic.length, p += 4);
          if (!(value = sigSSHToASN1(value, type)))
            continue;
          if (key.verify(verifyData, value, algo) === true)
            ret.push(key);
        }
        sigParser.clear();
        bufferParser.clear();
        if (curHostKeyParsed)
          ret.push(curHostKeyParsed);
        cb(null, ret);
      });
      client._protocol.openssh_hostKeysProve(proveKeys);
      return;
    }
    process.nextTick(cb, new Error("strictVendor enabled and server is not OpenSSH or compatible version"));
  }
  function getKeyAlgos(client, key, serverSigAlgs) {
    switch (key.type) {
      case "ssh-rsa":
        if (client._protocol._compatFlags & COMPAT.IMPLY_RSA_SHA2_SIGALGS) {
          if (!Array.isArray(serverSigAlgs))
            serverSigAlgs = ["rsa-sha2-256", "rsa-sha2-512"];
          else
            serverSigAlgs = ["rsa-sha2-256", "rsa-sha2-512", ...serverSigAlgs];
        }
        if (Array.isArray(serverSigAlgs)) {
          if (serverSigAlgs.indexOf("rsa-sha2-256") !== -1)
            return [["rsa-sha2-256", "sha256"]];
          if (serverSigAlgs.indexOf("rsa-sha2-512") !== -1)
            return [["rsa-sha2-512", "sha512"]];
          if (serverSigAlgs.indexOf("ssh-rsa") === -1)
            return [];
        }
        return [["ssh-rsa", "sha1"]];
    }
  }
  module.exports = Client;
});

// node_modules/ssh2/lib/http-agents.js
var require_http_agents = __commonJS(function(exports) {
  var { Agent: HttpAgent } = __require("http");
  var { Agent: HttpsAgent } = __require("https");
  var { connect: tlsConnect } = __require("tls");
  var Client;
  for (const ctor of [HttpAgent, HttpsAgent]) {

    class SSHAgent extends ctor {
      constructor(connectCfg, agentOptions) {
        super(agentOptions);
        this._connectCfg = connectCfg;
        this._defaultSrcIP = agentOptions && agentOptions.srcIP || "localhost";
      }
      createConnection(options, cb) {
        const srcIP = options && options.localAddress || this._defaultSrcIP;
        const srcPort = options && options.localPort || 0;
        const dstIP = options.host;
        const dstPort = options.port;
        if (Client === undefined)
          Client = require_client();
        const client = new Client;
        let triedForward = false;
        client.on("ready", () => {
          client.forwardOut(srcIP, srcPort, dstIP, dstPort, (err, stream) => {
            triedForward = true;
            if (err) {
              client.end();
              return cb(err);
            }
            stream.once("close", () => client.end());
            cb(null, decorateStream(stream, ctor, options));
          });
        }).on("error", cb).on("close", () => {
          if (!triedForward)
            cb(new Error("Unexpected connection close"));
        }).connect(this._connectCfg);
      }
    }
    exports[ctor === HttpAgent ? "SSHTTPAgent" : "SSHTTPSAgent"] = SSHAgent;
  }
  function noop() {}
  function decorateStream(stream, ctor, options) {
    if (ctor === HttpAgent) {
      stream.setKeepAlive = noop;
      stream.setNoDelay = noop;
      stream.setTimeout = noop;
      stream.ref = noop;
      stream.unref = noop;
      stream.destroySoon = stream.destroy;
      return stream;
    }
    options.socket = stream;
    const wrapped = tlsConnect(options);
    const onClose = (() => {
      let called = false;
      return () => {
        if (called)
          return;
        called = true;
        if (stream.isPaused())
          stream.resume();
      };
    })();
    wrapped.on("end", onClose).on("close", onClose);
    return wrapped;
  }
});

// node_modules/ssh2/lib/server.js
var require_server = __commonJS(function(exports, module) {
  var { Server: netServer } = __require("net");
  var EventEmitter = __require("events");
  var { listenerCount } = EventEmitter;
  var {
    CHANNEL_OPEN_FAILURE,
    DEFAULT_CIPHER,
    DEFAULT_COMPRESSION,
    DEFAULT_KEX,
    DEFAULT_MAC,
    DEFAULT_SERVER_HOST_KEY,
    DISCONNECT_REASON,
    DISCONNECT_REASON_BY_VALUE,
    SUPPORTED_CIPHER,
    SUPPORTED_COMPRESSION,
    SUPPORTED_KEX,
    SUPPORTED_MAC,
    SUPPORTED_SERVER_HOST_KEY
  } = require_constants();
  var { init: cryptoInit } = require_crypto();
  var { KexInit } = require_kex();
  var { parseKey } = require_keyParser();
  var Protocol = require_Protocol();
  var { SFTP } = require_SFTP();
  var { writeUInt32BE } = require_utils();
  var {
    Channel,
    MAX_WINDOW,
    PACKET_SIZE,
    windowAdjust,
    WINDOW_THRESHOLD
  } = require_Channel();
  var {
    ChannelManager,
    generateAlgorithmList,
    isWritable,
    onChannelOpenFailure,
    onCHANNEL_CLOSE
  } = require_utils2();
  var MAX_PENDING_AUTHS = 10;

  class AuthContext extends EventEmitter {
    constructor(protocol, username, service, method, cb) {
      super();
      this.username = this.user = username;
      this.service = service;
      this.method = method;
      this._initialResponse = false;
      this._finalResponse = false;
      this._multistep = false;
      this._cbfinal = (allowed, methodsLeft, isPartial) => {
        if (!this._finalResponse) {
          this._finalResponse = true;
          cb(this, allowed, methodsLeft, isPartial);
        }
      };
      this._protocol = protocol;
    }
    accept() {
      this._cleanup && this._cleanup();
      this._initialResponse = true;
      this._cbfinal(true);
    }
    reject(methodsLeft, isPartial) {
      this._cleanup && this._cleanup();
      this._initialResponse = true;
      this._cbfinal(false, methodsLeft, isPartial);
    }
  }

  class KeyboardAuthContext extends AuthContext {
    constructor(protocol, username, service, method, submethods, cb) {
      super(protocol, username, service, method, cb);
      this._multistep = true;
      this._cb = undefined;
      this._onInfoResponse = (responses) => {
        const callback = this._cb;
        if (callback) {
          this._cb = undefined;
          callback(responses);
        }
      };
      this.submethods = submethods;
      this.on("abort", () => {
        this._cb && this._cb(new Error("Authentication request aborted"));
      });
    }
    prompt(prompts, title, instructions, cb) {
      if (!Array.isArray(prompts))
        prompts = [prompts];
      if (typeof title === "function") {
        cb = title;
        title = instructions = undefined;
      } else if (typeof instructions === "function") {
        cb = instructions;
        instructions = undefined;
      } else if (typeof cb !== "function") {
        cb = undefined;
      }
      for (let i = 0;i < prompts.length; ++i) {
        if (typeof prompts[i] === "string") {
          prompts[i] = {
            prompt: prompts[i],
            echo: true
          };
        }
      }
      this._cb = cb;
      this._initialResponse = true;
      this._protocol.authInfoReq(title, instructions, prompts);
    }
  }

  class PKAuthContext extends AuthContext {
    constructor(protocol, username, service, method, pkInfo, cb) {
      super(protocol, username, service, method, cb);
      this.key = { algo: pkInfo.keyAlgo, data: pkInfo.key };
      this.hashAlgo = pkInfo.hashAlgo;
      this.signature = pkInfo.signature;
      this.blob = pkInfo.blob;
      this._requestedKeyAlgo = pkInfo.requestedKeyAlgo;
    }
    accept() {
      if (!this.signature) {
        this._initialResponse = true;
        this._protocol.authPKOK(this._requestedKeyAlgo || this.key.algo, this.key.data);
      } else {
        AuthContext.prototype.accept.call(this);
      }
    }
  }

  class HostbasedAuthContext extends AuthContext {
    constructor(protocol, username, service, method, pkInfo, cb) {
      super(protocol, username, service, method, cb);
      this.key = { algo: pkInfo.keyAlgo, data: pkInfo.key };
      this.hashAlgo = pkInfo.hashAlgo;
      this.signature = pkInfo.signature;
      this.blob = pkInfo.blob;
      this.localHostname = pkInfo.localHostname;
      this.localUsername = pkInfo.localUsername;
    }
  }

  class PwdAuthContext extends AuthContext {
    constructor(protocol, username, service, method, password, cb) {
      super(protocol, username, service, method, cb);
      this.password = password;
      this._changeCb = undefined;
    }
    requestChange(prompt, cb) {
      if (this._changeCb)
        throw new Error("Change request already in progress");
      if (typeof prompt !== "string")
        throw new Error("prompt argument must be a string");
      if (typeof cb !== "function")
        throw new Error("Callback argument must be a function");
      this._changeCb = cb;
      this._protocol.authPasswdChg(prompt);
    }
  }

  class Session extends EventEmitter {
    constructor(client, info, localChan) {
      super();
      this.type = "session";
      this.subtype = undefined;
      this.server = true;
      this._ending = false;
      this._channel = undefined;
      this._chanInfo = {
        type: "session",
        incoming: {
          id: localChan,
          window: MAX_WINDOW,
          packetSize: PACKET_SIZE,
          state: "open"
        },
        outgoing: {
          id: info.sender,
          window: info.window,
          packetSize: info.packetSize,
          state: "open"
        }
      };
    }
  }

  class Server extends EventEmitter {
    constructor(cfg, listener) {
      super();
      if (typeof cfg !== "object" || cfg === null)
        throw new Error("Missing configuration object");
      const hostKeys = Object.create(null);
      const hostKeyAlgoOrder = [];
      const hostKeys_ = cfg.hostKeys;
      if (!Array.isArray(hostKeys_))
        throw new Error("hostKeys must be an array");
      const cfgAlgos = typeof cfg.algorithms === "object" && cfg.algorithms !== null ? cfg.algorithms : {};
      const hostKeyAlgos = generateAlgorithmList(cfgAlgos.serverHostKey, DEFAULT_SERVER_HOST_KEY, SUPPORTED_SERVER_HOST_KEY);
      for (let i = 0;i < hostKeys_.length; ++i) {
        let privateKey;
        if (Buffer.isBuffer(hostKeys_[i]) || typeof hostKeys_[i] === "string")
          privateKey = parseKey(hostKeys_[i]);
        else
          privateKey = parseKey(hostKeys_[i].key, hostKeys_[i].passphrase);
        if (privateKey instanceof Error)
          throw new Error(`Cannot parse privateKey: ${privateKey.message}`);
        if (Array.isArray(privateKey)) {
          privateKey = privateKey[0];
        }
        if (privateKey.getPrivatePEM() === null)
          throw new Error("privateKey value contains an invalid private key");
        if (hostKeyAlgoOrder.includes(privateKey.type))
          continue;
        if (privateKey.type === "ssh-rsa") {
          let sha1Pos = hostKeyAlgos.indexOf("ssh-rsa");
          const sha256Pos = hostKeyAlgos.indexOf("rsa-sha2-256");
          const sha512Pos = hostKeyAlgos.indexOf("rsa-sha2-512");
          if (sha1Pos === -1) {
            sha1Pos = Infinity;
          }
          [sha1Pos, sha256Pos, sha512Pos].sort(compareNumbers).forEach((pos) => {
            if (pos === -1)
              return;
            let type;
            switch (pos) {
              case sha1Pos:
                type = "ssh-rsa";
                break;
              case sha256Pos:
                type = "rsa-sha2-256";
                break;
              case sha512Pos:
                type = "rsa-sha2-512";
                break;
              default:
                return;
            }
            hostKeys[type] = privateKey;
            hostKeyAlgoOrder.push(type);
          });
        } else {
          hostKeys[privateKey.type] = privateKey;
          hostKeyAlgoOrder.push(privateKey.type);
        }
      }
      const algorithms = {
        kex: generateAlgorithmList(cfgAlgos.kex, DEFAULT_KEX, SUPPORTED_KEX).concat(["kex-strict-s-v00@openssh.com"]),
        serverHostKey: hostKeyAlgoOrder,
        cs: {
          cipher: generateAlgorithmList(cfgAlgos.cipher, DEFAULT_CIPHER, SUPPORTED_CIPHER),
          mac: generateAlgorithmList(cfgAlgos.hmac, DEFAULT_MAC, SUPPORTED_MAC),
          compress: generateAlgorithmList(cfgAlgos.compress, DEFAULT_COMPRESSION, SUPPORTED_COMPRESSION),
          lang: []
        },
        sc: undefined
      };
      algorithms.sc = algorithms.cs;
      if (typeof listener === "function")
        this.on("connection", listener);
      const origDebug = typeof cfg.debug === "function" ? cfg.debug : undefined;
      const ident = cfg.ident ? Buffer.from(cfg.ident) : undefined;
      const offer = new KexInit(algorithms);
      this._srv = new netServer((socket) => {
        if (this._connections >= this.maxConnections) {
          socket.destroy();
          return;
        }
        ++this._connections;
        socket.once("close", () => {
          --this._connections;
        });
        let debug;
        if (origDebug) {
          const debugPrefix = `[${process.hrtime().join(".")}] `;
          debug = (msg) => {
            origDebug(`${debugPrefix}${msg}`);
          };
        }
        new Client(socket, hostKeys, ident, offer, debug, this, cfg);
      }).on("error", (err) => {
        this.emit("error", err);
      }).on("listening", () => {
        this.emit("listening");
      }).on("close", () => {
        this.emit("close");
      });
      this._connections = 0;
      this.maxConnections = Infinity;
    }
    injectSocket(socket) {
      this._srv.emit("connection", socket);
    }
    listen(...args) {
      this._srv.listen(...args);
      return this;
    }
    address() {
      return this._srv.address();
    }
    getConnections(cb) {
      this._srv.getConnections(cb);
      return this;
    }
    close(cb) {
      this._srv.close(cb);
      return this;
    }
    ref() {
      this._srv.ref();
      return this;
    }
    unref() {
      this._srv.unref();
      return this;
    }
  }
  Server.KEEPALIVE_CLIENT_INTERVAL = 15000;
  Server.KEEPALIVE_CLIENT_COUNT_MAX = 3;

  class Client extends EventEmitter {
    constructor(socket, hostKeys, ident, offer, debug, server, srvCfg) {
      super();
      let exchanges = 0;
      let acceptedAuthSvc = false;
      let pendingAuths = [];
      let authCtx;
      let kaTimer;
      let onPacket;
      const unsentGlobalRequestsReplies = [];
      this._sock = socket;
      this._chanMgr = new ChannelManager(this);
      this._debug = debug;
      this.noMoreSessions = false;
      this.authenticated = false;
      function onClientPreHeaderError(err) {}
      this.on("error", onClientPreHeaderError);
      const DEBUG_HANDLER = !debug ? undefined : (p, display, msg) => {
        debug(`Debug output from client: ${JSON.stringify(msg)}`);
      };
      const kaIntvl = typeof srvCfg.keepaliveInterval === "number" && isFinite(srvCfg.keepaliveInterval) && srvCfg.keepaliveInterval > 0 ? srvCfg.keepaliveInterval : typeof Server.KEEPALIVE_CLIENT_INTERVAL === "number" && isFinite(Server.KEEPALIVE_CLIENT_INTERVAL) && Server.KEEPALIVE_CLIENT_INTERVAL > 0 ? Server.KEEPALIVE_CLIENT_INTERVAL : -1;
      const kaCountMax = typeof srvCfg.keepaliveCountMax === "number" && isFinite(srvCfg.keepaliveCountMax) && srvCfg.keepaliveCountMax >= 0 ? srvCfg.keepaliveCountMax : typeof Server.KEEPALIVE_CLIENT_COUNT_MAX === "number" && isFinite(Server.KEEPALIVE_CLIENT_COUNT_MAX) && Server.KEEPALIVE_CLIENT_COUNT_MAX >= 0 ? Server.KEEPALIVE_CLIENT_COUNT_MAX : -1;
      let kaCurCount = 0;
      if (kaIntvl !== -1 && kaCountMax !== -1) {
        this.once("ready", () => {
          const onClose = () => {
            clearInterval(kaTimer);
          };
          this.on("close", onClose).on("end", onClose);
          kaTimer = setInterval(() => {
            if (++kaCurCount > kaCountMax) {
              clearInterval(kaTimer);
              const err = new Error("Keepalive timeout");
              err.level = "client-timeout";
              this.emit("error", err);
              this.end();
            } else {
              proto.ping();
            }
          }, kaIntvl);
        });
        onPacket = () => {
          kaTimer && kaTimer.refresh();
          kaCurCount = 0;
        };
      }
      const proto = this._protocol = new Protocol({
        server: true,
        hostKeys,
        ident,
        offer,
        onPacket,
        greeting: srvCfg.greeting,
        banner: srvCfg.banner,
        onWrite: (data) => {
          if (isWritable(socket))
            socket.write(data);
        },
        onError: (err) => {
          if (!proto._destruct)
            socket.removeAllListeners("data");
          this.emit("error", err);
          try {
            socket.end();
          } catch {}
        },
        onHeader: (header) => {
          this.removeListener("error", onClientPreHeaderError);
          const info = {
            ip: socket.remoteAddress,
            family: socket.remoteFamily,
            port: socket.remotePort,
            header
          };
          if (!server.emit("connection", this, info)) {
            proto.disconnect(DISCONNECT_REASON.BY_APPLICATION);
            socket.end();
            return;
          }
          if (header.greeting)
            this.emit("greeting", header.greeting);
        },
        onHandshakeComplete: (negotiated) => {
          if (++exchanges > 1)
            this.emit("rekey");
          this.emit("handshake", negotiated);
        },
        debug,
        messageHandlers: {
          DEBUG: DEBUG_HANDLER,
          DISCONNECT: (p, reason, desc) => {
            if (reason !== DISCONNECT_REASON.BY_APPLICATION) {
              if (!desc) {
                desc = DISCONNECT_REASON_BY_VALUE[reason];
                if (desc === undefined)
                  desc = `Unexpected disconnection reason: ${reason}`;
              }
              const err = new Error(desc);
              err.code = reason;
              this.emit("error", err);
            }
            socket.end();
          },
          CHANNEL_OPEN: (p, info) => {
            {
              let valid = true;
              this._chanMgr.iterate((id, val) => {
                if (val && val.constructor) {
                  switch (val.constructor) {
                    case Session:
                      if (val.server === true && val._chanInfo.outgoing.id === info.sender) {
                        valid = false;
                        return false;
                      }
                      break;
                    case Channel:
                      if (val.server === true && val.outgoing.id === info.sender) {
                        valid = false;
                        return false;
                      }
                      break;
                  }
                }
              });
              if (!valid) {
                proto.disconnect(DISCONNECT_REASON.PROTOCOL_ERROR);
                socket.end();
                return;
              }
            }
            if (info.type === "session" && this.noMoreSessions || !this.authenticated) {
              const reasonCode = CHANNEL_OPEN_FAILURE.ADMINISTRATIVELY_PROHIBITED;
              return proto.channelOpenFail(info.sender, reasonCode);
            }
            let localChan = -1;
            let reason;
            let replied = false;
            let accept;
            const reject = () => {
              if (replied)
                return;
              replied = true;
              if (reason === undefined) {
                if (localChan === -1)
                  reason = CHANNEL_OPEN_FAILURE.RESOURCE_SHORTAGE;
                else
                  reason = CHANNEL_OPEN_FAILURE.CONNECT_FAILED;
              }
              if (localChan !== -1)
                this._chanMgr.remove(localChan);
              proto.channelOpenFail(info.sender, reason, "");
            };
            const reserveChannel = () => {
              localChan = this._chanMgr.add();
              if (localChan === -1) {
                reason = CHANNEL_OPEN_FAILURE.RESOURCE_SHORTAGE;
                if (debug) {
                  debug("Automatic rejection of incoming channel open: " + "no channels available");
                }
              }
              return localChan !== -1;
            };
            const data = info.data;
            switch (info.type) {
              case "session":
                if (listenerCount(this, "session") && reserveChannel()) {
                  accept = () => {
                    if (replied)
                      return;
                    replied = true;
                    const instance = new Session(this, info, localChan);
                    this._chanMgr.update(localChan, instance);
                    proto.channelOpenConfirm(info.sender, localChan, MAX_WINDOW, PACKET_SIZE);
                    return instance;
                  };
                  this.emit("session", accept, reject);
                  return;
                }
                break;
              case "direct-tcpip":
                if (listenerCount(this, "tcpip") && reserveChannel()) {
                  accept = () => {
                    if (replied)
                      return;
                    replied = true;
                    const chanInfo = {
                      type: undefined,
                      incoming: {
                        id: localChan,
                        window: MAX_WINDOW,
                        packetSize: PACKET_SIZE,
                        state: "open"
                      },
                      outgoing: {
                        id: info.sender,
                        window: info.window,
                        packetSize: info.packetSize,
                        state: "open"
                      }
                    };
                    const stream = new Channel(this, chanInfo, { server: true });
                    this._chanMgr.update(localChan, stream);
                    proto.channelOpenConfirm(info.sender, localChan, MAX_WINDOW, PACKET_SIZE);
                    return stream;
                  };
                  this.emit("tcpip", accept, reject, data);
                  return;
                }
                break;
              case "direct-streamlocal@openssh.com":
                if (listenerCount(this, "openssh.streamlocal") && reserveChannel()) {
                  accept = () => {
                    if (replied)
                      return;
                    replied = true;
                    const chanInfo = {
                      type: undefined,
                      incoming: {
                        id: localChan,
                        window: MAX_WINDOW,
                        packetSize: PACKET_SIZE,
                        state: "open"
                      },
                      outgoing: {
                        id: info.sender,
                        window: info.window,
                        packetSize: info.packetSize,
                        state: "open"
                      }
                    };
                    const stream = new Channel(this, chanInfo, { server: true });
                    this._chanMgr.update(localChan, stream);
                    proto.channelOpenConfirm(info.sender, localChan, MAX_WINDOW, PACKET_SIZE);
                    return stream;
                  };
                  this.emit("openssh.streamlocal", accept, reject, data);
                  return;
                }
                break;
              default:
                reason = CHANNEL_OPEN_FAILURE.UNKNOWN_CHANNEL_TYPE;
                if (debug) {
                  debug("Automatic rejection of unsupported incoming channel open" + ` type: ${info.type}`);
                }
            }
            if (reason === undefined) {
              reason = CHANNEL_OPEN_FAILURE.ADMINISTRATIVELY_PROHIBITED;
              if (debug) {
                debug("Automatic rejection of unexpected incoming channel open" + ` for: ${info.type}`);
              }
            }
            reject();
          },
          CHANNEL_OPEN_CONFIRMATION: (p, info) => {
            const channel = this._chanMgr.get(info.recipient);
            if (typeof channel !== "function")
              return;
            const chanInfo = {
              type: channel.type,
              incoming: {
                id: info.recipient,
                window: MAX_WINDOW,
                packetSize: PACKET_SIZE,
                state: "open"
              },
              outgoing: {
                id: info.sender,
                window: info.window,
                packetSize: info.packetSize,
                state: "open"
              }
            };
            const instance = new Channel(this, chanInfo, { server: true });
            this._chanMgr.update(info.recipient, instance);
            channel(undefined, instance);
          },
          CHANNEL_OPEN_FAILURE: (p, recipient, reason, description) => {
            const channel = this._chanMgr.get(recipient);
            if (typeof channel !== "function")
              return;
            const info = { reason, description };
            onChannelOpenFailure(this, recipient, info, channel);
          },
          CHANNEL_DATA: (p, recipient, data) => {
            let channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.constructor === Session) {
              channel = channel._channel;
              if (!channel)
                return;
            }
            if (channel.incoming.window === 0 || data.length > channel.incoming.window) {
              return;
            }
            channel.incoming.window -= data.length;
            if (channel.push(data) === false) {
              channel._waitChanDrain = true;
              return;
            }
            if (channel.incoming.window <= WINDOW_THRESHOLD)
              windowAdjust(channel);
          },
          CHANNEL_EXTENDED_DATA: (p, recipient, data, type) => {},
          CHANNEL_WINDOW_ADJUST: (p, recipient, amount) => {
            let channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.constructor === Session) {
              channel = channel._channel;
              if (!channel)
                return;
            }
            channel.outgoing.window += amount;
            if (channel._waitWindow) {
              channel._waitWindow = false;
              if (channel._chunk) {
                channel._write(channel._chunk, null, channel._chunkcb);
              } else if (channel._chunkcb) {
                channel._chunkcb();
              } else if (channel._chunkErr) {
                channel.stderr._write(channel._chunkErr, null, channel._chunkcbErr);
              } else if (channel._chunkcbErr) {
                channel._chunkcbErr();
              }
            }
          },
          CHANNEL_SUCCESS: (p, recipient) => {
            let channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.constructor === Session) {
              channel = channel._channel;
              if (!channel)
                return;
            }
            if (channel._callbacks.length)
              channel._callbacks.shift()(false);
          },
          CHANNEL_FAILURE: (p, recipient) => {
            let channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.constructor === Session) {
              channel = channel._channel;
              if (!channel)
                return;
            }
            if (channel._callbacks.length)
              channel._callbacks.shift()(true);
          },
          CHANNEL_REQUEST: (p, recipient, type, wantReply, data) => {
            const session = this._chanMgr.get(recipient);
            if (typeof session !== "object" || session === null)
              return;
            let replied = false;
            let accept;
            let reject;
            if (session.constructor !== Session) {
              if (wantReply)
                proto.channelFailure(session.outgoing.id);
              return;
            }
            if (wantReply) {
              if (type !== "shell" && type !== "exec" && type !== "subsystem") {
                accept = () => {
                  if (replied || session._ending || session._channel)
                    return;
                  replied = true;
                  proto.channelSuccess(session._chanInfo.outgoing.id);
                };
              }
              reject = () => {
                if (replied || session._ending || session._channel)
                  return;
                replied = true;
                proto.channelFailure(session._chanInfo.outgoing.id);
              };
            }
            if (session._ending) {
              reject && reject();
              return;
            }
            switch (type) {
              case "env":
                if (listenerCount(session, "env")) {
                  session.emit("env", accept, reject, {
                    key: data.name,
                    val: data.value
                  });
                  return;
                }
                break;
              case "pty-req":
                if (listenerCount(session, "pty")) {
                  session.emit("pty", accept, reject, data);
                  return;
                }
                break;
              case "window-change":
                if (listenerCount(session, "window-change"))
                  session.emit("window-change", accept, reject, data);
                else
                  reject && reject();
                break;
              case "x11-req":
                if (listenerCount(session, "x11")) {
                  session.emit("x11", accept, reject, data);
                  return;
                }
                break;
              case "signal":
                if (listenerCount(session, "signal")) {
                  session.emit("signal", accept, reject, {
                    name: data
                  });
                  return;
                }
                break;
              case "auth-agent-req@openssh.com":
                if (listenerCount(session, "auth-agent")) {
                  session.emit("auth-agent", accept, reject);
                  return;
                }
                break;
              case "shell":
                if (listenerCount(session, "shell")) {
                  accept = () => {
                    if (replied || session._ending || session._channel)
                      return;
                    replied = true;
                    if (wantReply)
                      proto.channelSuccess(session._chanInfo.outgoing.id);
                    const channel = new Channel(this, session._chanInfo, { server: true });
                    channel.subtype = session.subtype = type;
                    session._channel = channel;
                    return channel;
                  };
                  session.emit("shell", accept, reject);
                  return;
                }
                break;
              case "exec":
                if (listenerCount(session, "exec")) {
                  accept = () => {
                    if (replied || session._ending || session._channel)
                      return;
                    replied = true;
                    if (wantReply)
                      proto.channelSuccess(session._chanInfo.outgoing.id);
                    const channel = new Channel(this, session._chanInfo, { server: true });
                    channel.subtype = session.subtype = type;
                    session._channel = channel;
                    return channel;
                  };
                  session.emit("exec", accept, reject, {
                    command: data
                  });
                  return;
                }
                break;
              case "subsystem": {
                let useSFTP = data === "sftp";
                accept = () => {
                  if (replied || session._ending || session._channel)
                    return;
                  replied = true;
                  if (wantReply)
                    proto.channelSuccess(session._chanInfo.outgoing.id);
                  let instance;
                  if (useSFTP) {
                    instance = new SFTP(this, session._chanInfo, {
                      server: true,
                      debug
                    });
                  } else {
                    instance = new Channel(this, session._chanInfo, { server: true });
                    instance.subtype = session.subtype = `${type}:${data}`;
                  }
                  session._channel = instance;
                  return instance;
                };
                if (data === "sftp") {
                  if (listenerCount(session, "sftp")) {
                    session.emit("sftp", accept, reject);
                    return;
                  }
                  useSFTP = false;
                }
                if (listenerCount(session, "subsystem")) {
                  session.emit("subsystem", accept, reject, {
                    name: data
                  });
                  return;
                }
                break;
              }
            }
            debug && debug(`Automatic rejection of incoming channel request: ${type}`);
            reject && reject();
          },
          CHANNEL_EOF: (p, recipient) => {
            let channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.constructor === Session) {
              if (!channel._ending) {
                channel._ending = true;
                channel.emit("eof");
                channel.emit("end");
              }
              channel = channel._channel;
              if (!channel)
                return;
            }
            if (channel.incoming.state !== "open")
              return;
            channel.incoming.state = "eof";
            if (channel.readable)
              channel.push(null);
          },
          CHANNEL_CLOSE: (p, recipient) => {
            let channel = this._chanMgr.get(recipient);
            if (typeof channel !== "object" || channel === null)
              return;
            if (channel.constructor === Session) {
              channel._ending = true;
              channel.emit("close");
              channel = channel._channel;
              if (!channel)
                return;
            }
            onCHANNEL_CLOSE(this, recipient, channel);
          },
          SERVICE_REQUEST: (p, service) => {
            if (exchanges === 0 || acceptedAuthSvc || this.authenticated || service !== "ssh-userauth") {
              proto.disconnect(DISCONNECT_REASON.SERVICE_NOT_AVAILABLE);
              socket.end();
              return;
            }
            acceptedAuthSvc = true;
            proto.serviceAccept(service);
          },
          USERAUTH_REQUEST: (p, username, service, method, methodData) => {
            if (exchanges === 0 || this.authenticated || authCtx && (authCtx.username !== username || authCtx.service !== service) || method !== "password" && method !== "publickey" && method !== "hostbased" && method !== "keyboard-interactive" && method !== "none" || pendingAuths.length === MAX_PENDING_AUTHS) {
              proto.disconnect(DISCONNECT_REASON.PROTOCOL_ERROR);
              socket.end();
              return;
            } else if (service !== "ssh-connection") {
              proto.disconnect(DISCONNECT_REASON.SERVICE_NOT_AVAILABLE);
              socket.end();
              return;
            }
            let ctx;
            switch (method) {
              case "keyboard-interactive":
                ctx = new KeyboardAuthContext(proto, username, service, method, methodData, onAuthDecide);
                break;
              case "publickey":
                ctx = new PKAuthContext(proto, username, service, method, methodData, onAuthDecide);
                break;
              case "hostbased":
                ctx = new HostbasedAuthContext(proto, username, service, method, methodData, onAuthDecide);
                break;
              case "password":
                if (authCtx && authCtx instanceof PwdAuthContext && authCtx._changeCb) {
                  const cb = authCtx._changeCb;
                  authCtx._changeCb = undefined;
                  cb(methodData.newPassword);
                  return;
                }
                ctx = new PwdAuthContext(proto, username, service, method, methodData, onAuthDecide);
                break;
              case "none":
                ctx = new AuthContext(proto, username, service, method, onAuthDecide);
                break;
            }
            if (authCtx) {
              if (!authCtx._initialResponse) {
                return pendingAuths.push(ctx);
              } else if (authCtx._multistep && !authCtx._finalResponse) {
                authCtx._cleanup && authCtx._cleanup();
                authCtx.emit("abort");
              }
            }
            authCtx = ctx;
            if (listenerCount(this, "authentication"))
              this.emit("authentication", authCtx);
            else
              authCtx.reject();
          },
          USERAUTH_INFO_RESPONSE: (p, responses) => {
            if (authCtx && authCtx instanceof KeyboardAuthContext)
              authCtx._onInfoResponse(responses);
          },
          GLOBAL_REQUEST: (p, name, wantReply, data) => {
            const reply = {
              type: null,
              buf: null
            };
            function setReply(type, buf) {
              reply.type = type;
              reply.buf = buf;
              sendReplies();
            }
            if (wantReply)
              unsentGlobalRequestsReplies.push(reply);
            if ((name === "tcpip-forward" || name === "cancel-tcpip-forward" || name === "no-more-sessions@openssh.com" || name === "streamlocal-forward@openssh.com" || name === "cancel-streamlocal-forward@openssh.com") && listenerCount(this, "request") && this.authenticated) {
              let accept;
              let reject;
              if (wantReply) {
                let replied = false;
                accept = (chosenPort) => {
                  if (replied)
                    return;
                  replied = true;
                  let bufPort;
                  if (name === "tcpip-forward" && data.bindPort === 0 && typeof chosenPort === "number") {
                    bufPort = Buffer.allocUnsafe(4);
                    writeUInt32BE(bufPort, chosenPort, 0);
                  }
                  setReply("SUCCESS", bufPort);
                };
                reject = () => {
                  if (replied)
                    return;
                  replied = true;
                  setReply("FAILURE");
                };
              }
              if (name === "no-more-sessions@openssh.com") {
                this.noMoreSessions = true;
                accept && accept();
                return;
              }
              this.emit("request", accept, reject, name, data);
            } else if (wantReply) {
              setReply("FAILURE");
            }
          }
        }
      });
      socket.pause();
      cryptoInit.then(() => {
        proto.start();
        socket.on("data", (data) => {
          try {
            proto.parse(data, 0, data.length);
          } catch (ex) {
            this.emit("error", ex);
            try {
              if (isWritable(socket))
                socket.end();
            } catch {}
          }
        });
        socket.resume();
      }).catch((err) => {
        this.emit("error", err);
        try {
          if (isWritable(socket))
            socket.end();
        } catch {}
      });
      socket.on("error", (err) => {
        err.level = "socket";
        this.emit("error", err);
      }).once("end", () => {
        debug && debug("Socket ended");
        proto.cleanup();
        this.emit("end");
      }).once("close", () => {
        debug && debug("Socket closed");
        proto.cleanup();
        this.emit("close");
        const err = new Error("No response from server");
        this._chanMgr.cleanup(err);
      });
      const onAuthDecide = (ctx, allowed, methodsLeft, isPartial) => {
        if (authCtx === ctx && !this.authenticated) {
          if (allowed) {
            authCtx = undefined;
            this.authenticated = true;
            proto.authSuccess();
            pendingAuths = [];
            this.emit("ready");
          } else {
            proto.authFailure(methodsLeft, isPartial);
            if (pendingAuths.length) {
              authCtx = pendingAuths.pop();
              if (listenerCount(this, "authentication"))
                this.emit("authentication", authCtx);
              else
                authCtx.reject();
            }
          }
        }
      };
      function sendReplies() {
        while (unsentGlobalRequestsReplies.length > 0 && unsentGlobalRequestsReplies[0].type) {
          const reply = unsentGlobalRequestsReplies.shift();
          if (reply.type === "SUCCESS")
            proto.requestSuccess(reply.buf);
          if (reply.type === "FAILURE")
            proto.requestFailure();
        }
      }
    }
    end() {
      if (this._sock && isWritable(this._sock)) {
        this._protocol.disconnect(DISCONNECT_REASON.BY_APPLICATION);
        this._sock.end();
      }
      return this;
    }
    x11(originAddr, originPort, cb) {
      const opts = { originAddr, originPort };
      openChannel(this, "x11", opts, cb);
      return this;
    }
    forwardOut(boundAddr, boundPort, remoteAddr, remotePort, cb) {
      const opts = { boundAddr, boundPort, remoteAddr, remotePort };
      openChannel(this, "forwarded-tcpip", opts, cb);
      return this;
    }
    openssh_forwardOutStreamLocal(socketPath, cb) {
      const opts = { socketPath };
      openChannel(this, "forwarded-streamlocal@openssh.com", opts, cb);
      return this;
    }
    rekey(cb) {
      let error;
      try {
        this._protocol.rekey();
      } catch (ex) {
        error = ex;
      }
      if (typeof cb === "function") {
        if (error)
          process.nextTick(cb, error);
        else
          this.once("rekey", cb);
      }
    }
    setNoDelay(noDelay) {
      if (this._sock && typeof this._sock.setNoDelay === "function")
        this._sock.setNoDelay(noDelay);
      return this;
    }
  }
  function openChannel(self2, type, opts, cb) {
    const initWindow = MAX_WINDOW;
    const maxPacket = PACKET_SIZE;
    if (typeof opts === "function") {
      cb = opts;
      opts = {};
    }
    const wrapper = (err, stream) => {
      cb(err, stream);
    };
    wrapper.type = type;
    const localChan = self2._chanMgr.add(wrapper);
    if (localChan === -1) {
      cb(new Error("No free channels available"));
      return;
    }
    switch (type) {
      case "forwarded-tcpip":
        self2._protocol.forwardedTcpip(localChan, initWindow, maxPacket, opts);
        break;
      case "x11":
        self2._protocol.x11(localChan, initWindow, maxPacket, opts);
        break;
      case "forwarded-streamlocal@openssh.com":
        self2._protocol.openssh_forwardedStreamLocal(localChan, initWindow, maxPacket, opts);
        break;
      default:
        throw new Error(`Unsupported channel type: ${type}`);
    }
  }
  function compareNumbers(a, b) {
    return a - b;
  }
  module.exports = Server;
  module.exports.IncomingClient = Client;
});

// node_modules/ssh2/lib/keygen.js
var require_keygen = __commonJS(function(exports, module) {
  var {
    createCipheriv,
    generateKeyPair: generateKeyPair_,
    generateKeyPairSync: generateKeyPairSync_,
    getCurves,
    randomBytes
  } = __require("crypto");
  var { Ber } = require_lib();
  var bcrypt_pbkdf = require_bcrypt_pbkdf().pbkdf;
  var { CIPHER_INFO } = require_crypto();
  var SALT_LEN = 16;
  var DEFAULT_ROUNDS = 16;
  var curves = getCurves();
  var ciphers = new Map(Object.entries(CIPHER_INFO));
  function makeArgs(type, opts) {
    if (typeof type !== "string")
      throw new TypeError("Key type must be a string");
    const publicKeyEncoding = { type: "spki", format: "der" };
    const privateKeyEncoding = { type: "pkcs8", format: "der" };
    switch (type.toLowerCase()) {
      case "rsa": {
        if (typeof opts !== "object" || opts === null)
          throw new TypeError("Missing options object for RSA key");
        const modulusLength = opts.bits;
        if (!Number.isInteger(modulusLength))
          throw new TypeError("RSA bits must be an integer");
        if (modulusLength <= 0 || modulusLength > 16384)
          throw new RangeError("RSA bits must be non-zero and <= 16384");
        return ["rsa", { modulusLength, publicKeyEncoding, privateKeyEncoding }];
      }
      case "ecdsa": {
        if (typeof opts !== "object" || opts === null)
          throw new TypeError("Missing options object for ECDSA key");
        if (!Number.isInteger(opts.bits))
          throw new TypeError("ECDSA bits must be an integer");
        let namedCurve;
        switch (opts.bits) {
          case 256:
            namedCurve = "prime256v1";
            break;
          case 384:
            namedCurve = "secp384r1";
            break;
          case 521:
            namedCurve = "secp521r1";
            break;
          default:
            throw new Error("ECDSA bits must be 256, 384, or 521");
        }
        if (!curves.includes(namedCurve))
          throw new Error("Unsupported ECDSA bits value");
        return ["ec", { namedCurve, publicKeyEncoding, privateKeyEncoding }];
      }
      case "ed25519":
        return ["ed25519", { publicKeyEncoding, privateKeyEncoding }];
      default:
        throw new Error(`Unsupported key type: ${type}`);
    }
  }
  function parseDERs(keyType, pub, priv) {
    switch (keyType) {
      case "rsa": {
        let reader = new Ber.Reader(priv);
        reader.readSequence();
        if (reader.readInt() !== 0)
          throw new Error("Unsupported version in RSA private key");
        reader.readSequence();
        if (reader.readOID() !== "1.2.840.113549.1.1.1")
          throw new Error("Bad RSA private OID");
        if (reader.readByte() !== Ber.Null)
          throw new Error("Malformed RSA private key (expected null)");
        if (reader.readByte() !== 0) {
          throw new Error("Malformed RSA private key (expected zero-length null)");
        }
        reader = new Ber.Reader(reader.readString(Ber.OctetString, true));
        reader.readSequence();
        if (reader.readInt() !== 0)
          throw new Error("Unsupported version in RSA private key");
        const n = reader.readString(Ber.Integer, true);
        const e = reader.readString(Ber.Integer, true);
        const d = reader.readString(Ber.Integer, true);
        const p = reader.readString(Ber.Integer, true);
        const q = reader.readString(Ber.Integer, true);
        reader.readString(Ber.Integer, true);
        reader.readString(Ber.Integer, true);
        const iqmp = reader.readString(Ber.Integer, true);
        const keyName = Buffer.from("ssh-rsa");
        const privBuf = Buffer.allocUnsafe(4 + keyName.length + 4 + n.length + 4 + e.length + 4 + d.length + 4 + iqmp.length + 4 + p.length + 4 + q.length);
        let pos = 0;
        privBuf.writeUInt32BE(keyName.length, pos += 0);
        privBuf.set(keyName, pos += 4);
        privBuf.writeUInt32BE(n.length, pos += keyName.length);
        privBuf.set(n, pos += 4);
        privBuf.writeUInt32BE(e.length, pos += n.length);
        privBuf.set(e, pos += 4);
        privBuf.writeUInt32BE(d.length, pos += e.length);
        privBuf.set(d, pos += 4);
        privBuf.writeUInt32BE(iqmp.length, pos += d.length);
        privBuf.set(iqmp, pos += 4);
        privBuf.writeUInt32BE(p.length, pos += iqmp.length);
        privBuf.set(p, pos += 4);
        privBuf.writeUInt32BE(q.length, pos += p.length);
        privBuf.set(q, pos += 4);
        const pubBuf = Buffer.allocUnsafe(4 + keyName.length + 4 + e.length + 4 + n.length);
        pos = 0;
        pubBuf.writeUInt32BE(keyName.length, pos += 0);
        pubBuf.set(keyName, pos += 4);
        pubBuf.writeUInt32BE(e.length, pos += keyName.length);
        pubBuf.set(e, pos += 4);
        pubBuf.writeUInt32BE(n.length, pos += e.length);
        pubBuf.set(n, pos += 4);
        return { sshName: keyName.toString(), priv: privBuf, pub: pubBuf };
      }
      case "ec": {
        let reader = new Ber.Reader(pub);
        reader.readSequence();
        reader.readSequence();
        if (reader.readOID() !== "1.2.840.10045.2.1")
          throw new Error("Bad ECDSA public OID");
        reader.readOID();
        let pubBin = reader.readString(Ber.BitString, true);
        {
          let i = 0;
          for (;i < pubBin.length && pubBin[i] === 0; ++i)
            ;
          if (i > 0)
            pubBin = pubBin.slice(i);
        }
        reader = new Ber.Reader(priv);
        reader.readSequence();
        if (reader.readInt() !== 0)
          throw new Error("Unsupported version in ECDSA private key");
        reader.readSequence();
        if (reader.readOID() !== "1.2.840.10045.2.1")
          throw new Error("Bad ECDSA private OID");
        const curveOID = reader.readOID();
        let sshCurveName;
        switch (curveOID) {
          case "1.2.840.10045.3.1.7":
            sshCurveName = "nistp256";
            break;
          case "1.3.132.0.34":
            sshCurveName = "nistp384";
            break;
          case "1.3.132.0.35":
            sshCurveName = "nistp521";
            break;
          default:
            throw new Error("Unsupported curve in ECDSA private key");
        }
        reader = new Ber.Reader(reader.readString(Ber.OctetString, true));
        reader.readSequence();
        if (reader.readInt() !== 1)
          throw new Error("Unsupported version in ECDSA private key");
        const privBin = Buffer.concat([
          Buffer.from([0]),
          reader.readString(Ber.OctetString, true)
        ]);
        const keyName = Buffer.from(`ecdsa-sha2-${sshCurveName}`);
        sshCurveName = Buffer.from(sshCurveName);
        const privBuf = Buffer.allocUnsafe(4 + keyName.length + 4 + sshCurveName.length + 4 + pubBin.length + 4 + privBin.length);
        let pos = 0;
        privBuf.writeUInt32BE(keyName.length, pos += 0);
        privBuf.set(keyName, pos += 4);
        privBuf.writeUInt32BE(sshCurveName.length, pos += keyName.length);
        privBuf.set(sshCurveName, pos += 4);
        privBuf.writeUInt32BE(pubBin.length, pos += sshCurveName.length);
        privBuf.set(pubBin, pos += 4);
        privBuf.writeUInt32BE(privBin.length, pos += pubBin.length);
        privBuf.set(privBin, pos += 4);
        const pubBuf = Buffer.allocUnsafe(4 + keyName.length + 4 + sshCurveName.length + 4 + pubBin.length);
        pos = 0;
        pubBuf.writeUInt32BE(keyName.length, pos += 0);
        pubBuf.set(keyName, pos += 4);
        pubBuf.writeUInt32BE(sshCurveName.length, pos += keyName.length);
        pubBuf.set(sshCurveName, pos += 4);
        pubBuf.writeUInt32BE(pubBin.length, pos += sshCurveName.length);
        pubBuf.set(pubBin, pos += 4);
        return { sshName: keyName.toString(), priv: privBuf, pub: pubBuf };
      }
      case "ed25519": {
        let reader = new Ber.Reader(pub);
        reader.readSequence();
        reader.readSequence();
        if (reader.readOID() !== "1.3.101.112")
          throw new Error("Bad ED25519 public OID");
        let pubBin = reader.readString(Ber.BitString, true);
        if (pubBin.length !== 33 || pubBin[0] !== 0)
          throw new Error("Malformed ED25519 public key");
        pubBin = pubBin.slice(1);
        reader = new Ber.Reader(priv);
        reader.readSequence();
        if (reader.readInt() !== 0)
          throw new Error("Unsupported version in ED25519 private key");
        reader.readSequence();
        if (reader.readOID() !== "1.3.101.112")
          throw new Error("Bad ED25519 private OID");
        reader = new Ber.Reader(reader.readString(Ber.OctetString, true));
        const privBin = reader.readString(Ber.OctetString, true);
        const keyName = Buffer.from("ssh-ed25519");
        const privBuf = Buffer.allocUnsafe(4 + keyName.length + 4 + pubBin.length + 4 + (privBin.length + pubBin.length));
        let pos = 0;
        privBuf.writeUInt32BE(keyName.length, pos += 0);
        privBuf.set(keyName, pos += 4);
        privBuf.writeUInt32BE(pubBin.length, pos += keyName.length);
        privBuf.set(pubBin, pos += 4);
        privBuf.writeUInt32BE(privBin.length + pubBin.length, pos += pubBin.length);
        privBuf.set(privBin, pos += 4);
        privBuf.set(pubBin, pos += privBin.length);
        const pubBuf = Buffer.allocUnsafe(4 + keyName.length + 4 + pubBin.length);
        pos = 0;
        pubBuf.writeUInt32BE(keyName.length, pos += 0);
        pubBuf.set(keyName, pos += 4);
        pubBuf.writeUInt32BE(pubBin.length, pos += keyName.length);
        pubBuf.set(pubBin, pos += 4);
        return { sshName: keyName.toString(), priv: privBuf, pub: pubBuf };
      }
    }
  }
  function convertKeys(keyType, pub, priv, opts) {
    let format = "new";
    let encrypted;
    let comment = "";
    if (typeof opts === "object" && opts !== null) {
      if (typeof opts.comment === "string" && opts.comment)
        comment = opts.comment;
      if (typeof opts.format === "string" && opts.format)
        format = opts.format;
      if (opts.passphrase) {
        let passphrase;
        if (typeof opts.passphrase === "string")
          passphrase = Buffer.from(opts.passphrase);
        else if (Buffer.isBuffer(opts.passphrase))
          passphrase = opts.passphrase;
        else
          throw new Error("Invalid passphrase");
        if (opts.cipher === undefined)
          throw new Error("Missing cipher name");
        const cipher = ciphers.get(opts.cipher);
        if (cipher === undefined)
          throw new Error("Invalid cipher name");
        if (format === "new") {
          let rounds = DEFAULT_ROUNDS;
          if (opts.rounds !== undefined) {
            if (!Number.isInteger(opts.rounds))
              throw new TypeError("rounds must be an integer");
            if (opts.rounds > 0)
              rounds = opts.rounds;
          }
          const gen = Buffer.allocUnsafe(cipher.keyLen + cipher.ivLen);
          const salt = randomBytes(SALT_LEN);
          const r = bcrypt_pbkdf(passphrase, passphrase.length, salt, salt.length, gen, gen.length, rounds);
          if (r !== 0)
            return new Error("Failed to generate information to encrypt key");
          const kdfOptions = Buffer.allocUnsafe(4 + salt.length + 4);
          {
            let pos = 0;
            kdfOptions.writeUInt32BE(salt.length, pos += 0);
            kdfOptions.set(salt, pos += 4);
            kdfOptions.writeUInt32BE(rounds, pos += salt.length);
          }
          encrypted = {
            cipher,
            cipherName: opts.cipher,
            kdfName: "bcrypt",
            kdfOptions,
            key: gen.slice(0, cipher.keyLen),
            iv: gen.slice(cipher.keyLen)
          };
        }
      }
    }
    switch (format) {
      case "new": {
        let privateB64 = `-----BEGIN OPENSSH PRIVATE KEY-----
`;
        let publicB64;
        const cipherName = Buffer.from(encrypted ? encrypted.cipherName : "none");
        const kdfName = Buffer.from(encrypted ? encrypted.kdfName : "none");
        const kdfOptions = encrypted ? encrypted.kdfOptions : Buffer.alloc(0);
        const blockLen = encrypted ? encrypted.cipher.blockLen : 8;
        const parsed = parseDERs(keyType, pub, priv);
        const checkInt = randomBytes(4);
        const commentBin = Buffer.from(comment);
        const privBlobLen = 4 + 4 + parsed.priv.length + 4 + commentBin.length;
        let padding = [];
        for (let i = 1;(privBlobLen + padding.length) % blockLen; ++i)
          padding.push(i & 255);
        padding = Buffer.from(padding);
        let privBlob = Buffer.allocUnsafe(privBlobLen + padding.length);
        let extra;
        {
          let pos = 0;
          privBlob.set(checkInt, pos += 0);
          privBlob.set(checkInt, pos += 4);
          privBlob.set(parsed.priv, pos += 4);
          privBlob.writeUInt32BE(commentBin.length, pos += parsed.priv.length);
          privBlob.set(commentBin, pos += 4);
          privBlob.set(padding, pos += commentBin.length);
        }
        if (encrypted) {
          const options = { authTagLength: encrypted.cipher.authLen };
          const cipher = createCipheriv(encrypted.cipher.sslName, encrypted.key, encrypted.iv, options);
          cipher.setAutoPadding(false);
          privBlob = Buffer.concat([cipher.update(privBlob), cipher.final()]);
          if (encrypted.cipher.authLen > 0)
            extra = cipher.getAuthTag();
          else
            extra = Buffer.alloc(0);
          encrypted.key.fill(0);
          encrypted.iv.fill(0);
        } else {
          extra = Buffer.alloc(0);
        }
        const magicBytes = Buffer.from("openssh-key-v1\x00");
        const privBin = Buffer.allocUnsafe(magicBytes.length + 4 + cipherName.length + 4 + kdfName.length + 4 + kdfOptions.length + 4 + 4 + parsed.pub.length + 4 + privBlob.length + extra.length);
        {
          let pos = 0;
          privBin.set(magicBytes, pos += 0);
          privBin.writeUInt32BE(cipherName.length, pos += magicBytes.length);
          privBin.set(cipherName, pos += 4);
          privBin.writeUInt32BE(kdfName.length, pos += cipherName.length);
          privBin.set(kdfName, pos += 4);
          privBin.writeUInt32BE(kdfOptions.length, pos += kdfName.length);
          privBin.set(kdfOptions, pos += 4);
          privBin.writeUInt32BE(1, pos += kdfOptions.length);
          privBin.writeUInt32BE(parsed.pub.length, pos += 4);
          privBin.set(parsed.pub, pos += 4);
          privBin.writeUInt32BE(privBlob.length, pos += parsed.pub.length);
          privBin.set(privBlob, pos += 4);
          privBin.set(extra, pos += privBlob.length);
        }
        {
          const b64 = privBin.base64Slice(0, privBin.length);
          let formatted = b64.replace(/.{64}/g, `$&
`);
          if (b64.length & 63)
            formatted += `
`;
          privateB64 += formatted;
        }
        {
          const b64 = parsed.pub.base64Slice(0, parsed.pub.length);
          publicB64 = `${parsed.sshName} ${b64}${comment ? ` ${comment}` : ""}`;
        }
        privateB64 += `-----END OPENSSH PRIVATE KEY-----
`;
        return {
          private: privateB64,
          public: publicB64
        };
      }
      default:
        throw new Error("Invalid output key format");
    }
  }
  function noop() {}
  module.exports = {
    generateKeyPair: (keyType, opts, cb) => {
      if (typeof opts === "function") {
        cb = opts;
        opts = undefined;
      }
      if (typeof cb !== "function")
        cb = noop;
      const args = makeArgs(keyType, opts);
      generateKeyPair_(...args, (err, pub, priv) => {
        if (err)
          return cb(err);
        let ret;
        try {
          ret = convertKeys(args[0], pub, priv, opts);
        } catch (ex) {
          return cb(ex);
        }
        cb(null, ret);
      });
    },
    generateKeyPairSync: (keyType, opts) => {
      const args = makeArgs(keyType, opts);
      const { publicKey: pub, privateKey: priv } = generateKeyPairSync_(...args);
      return convertKeys(args[0], pub, priv, opts);
    }
  };
});

// node_modules/ssh2/lib/index.js
var require_lib2 = __commonJS(function(exports, module) {
  var {
    AgentProtocol,
    BaseAgent,
    createAgent,
    CygwinAgent,
    OpenSSHAgent,
    PageantAgent
  } = require_agent();
  var {
    SSHTTPAgent: HTTPAgent,
    SSHTTPSAgent: HTTPSAgent
  } = require_http_agents();
  var { parseKey } = require_keyParser();
  var {
    flagsToString,
    OPEN_MODE,
    STATUS_CODE,
    stringToFlags
  } = require_SFTP();
  module.exports = {
    AgentProtocol,
    BaseAgent,
    createAgent,
    Client: require_client(),
    CygwinAgent,
    HTTPAgent,
    HTTPSAgent,
    OpenSSHAgent,
    PageantAgent,
    Server: require_server(),
    utils: {
      parseKey,
      ...require_keygen(),
      sftp: {
        flagsToString,
        OPEN_MODE,
        STATUS_CODE,
        stringToFlags
      }
    }
  };
});

// node_modules/zod/v4/classic/coerce.js
var exports_coerce = {};
__export(exports_coerce, {
  bigint: () => bigint2,
  boolean: () => boolean3,
  date: () => date2,
  number: () => number3,
  string: () => string3
});

// src/service/server.ts
import { createServer } from "node:http";

// node_modules/zod/v4/core/util.js
function getEnumValues(entries) {
  const numericValues = Object.values(entries).filter((v) => typeof v === "number");
  const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
  return values;
}
function joinValues(array, separator = "|") {
  return array.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}

class Cached {
  constructor(getter) {
    this._getter = getter;
    this._value = undefined;
  }
  get value() {
    const getter = this._getter;
    if (getter !== undefined) {
      this._value = getter();
      this._getter = undefined;
    }
    return this._value;
  }
}
function cached(getter) {
  return new Cached(getter);
}
function nullish(input) {
  return input === null || input === undefined;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
  const ratio = val / step;
  const roundedRatio = Math.round(ratio);
  const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
  if (Math.abs(ratio - roundedRatio) < tolerance)
    return 0;
  return ratio - roundedRatio;
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
function rawShape(def) {
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
  return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
  Object.defineProperty(target, key, {
    get() {
      const value = getter();
      assignProp(this, key, value);
      return value;
    },
    enumerable: true,
    configurable: true
  });
}
function putProp(target, key, value) {
  if (key in target)
    assignProp(target, key, value);
  else
    target[key] = value;
}
function mirrorShape(target, source, keys, wrap) {
  const raw = sourceShape(source);
  for (const key of keys) {
    const desc = Object.getOwnPropertyDescriptor(raw, key);
    if (!desc.enumerable)
      continue;
    if (desc.get) {
      deferProp(target, key, () => {
        const value = source._zod.def.shape[key];
        return wrap ? wrap(value, key) : value;
      });
    } else
      putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
  }
}
function mirrorProps(target, source) {
  for (const key of Reflect.ownKeys(source)) {
    const desc = Object.getOwnPropertyDescriptor(source, key);
    if (!desc.enumerable)
      continue;
    if (desc.get)
      deferProp(target, key, () => source[key]);
    else
      putProp(target, key, desc.value);
  }
}
function mergeDefs(...defs) {
  const mergedDescriptors = {};
  for (const def of defs) {
    const descriptors = Object.getOwnPropertyDescriptors(def);
    Object.assign(mergedDescriptors, descriptors);
  }
  return Object.defineProperties({}, mergedDescriptors);
}
function esc(str) {
  return JSON.stringify(str);
}
function slugify(input) {
  return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
function isObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
var allowsEval = /* @__PURE__ */ cached(() => {
  if (globalConfig.jitless) {
    return false;
  }
  if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) {
    return false;
  }
  try {
    const F = Function;
    new F("");
    return true;
  } catch (_) {
    return false;
  }
});
function isPlainObject(o) {
  if (isObject(o) === false)
    return false;
  const ctor = o.constructor;
  if (ctor === undefined)
    return true;
  if (typeof ctor !== "function")
    return true;
  const prot = ctor.prototype;
  if (isObject(prot) === false)
    return false;
  if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
    return false;
  }
  return true;
}
function shallowClone(o) {
  if (isPlainObject(o))
    return { ...o };
  if (Array.isArray(o))
    return [...o];
  if (o instanceof Map)
    return new Map(o);
  if (o instanceof Set)
    return new Set(o);
  return o;
}
var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== undefined) {
    if (params?.error !== undefined)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function stringifyPrimitive(value) {
  if (typeof value === "bigint")
    return value.toString() + "n";
  if (typeof value === "string")
    return `"${value}"`;
  return `${value}`;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin !== undefined && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-3.4028234663852886e38, 3.4028234663852886e38],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
var BIGINT_FORMAT_RANGES = {
  int64: [/* @__PURE__ */ BigInt("-9223372036854775808"), /* @__PURE__ */ BigInt("9223372036854775807")],
  uint64: [/* @__PURE__ */ BigInt(0), /* @__PURE__ */ BigInt("18446744073709551615")]
};
function pick(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".pick() cannot be used on object schemas containing refinements");
  }
  const newShape = {};
  mirrorShape(newShape, schema, maskedKeys(schema, mask));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function maskedKeys(schema, mask) {
  const raw = sourceShape(schema);
  const keys = [];
  for (const key of Reflect.ownKeys(mask)) {
    if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) {
      throw new Error(`Unrecognized key: "${String(key)}"`);
    }
    if (mask[key])
      keys.push(key);
  }
  return keys;
}
function omit(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".omit() cannot be used on object schemas containing refinements");
  }
  const omitted = new Set(maskedKeys(schema, mask));
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted.has(key)));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function extend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to extend: expected a plain object");
  }
  const checks = schema._zod.def.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    const existingShape = sourceShape(schema);
    for (const key of Reflect.ownKeys(shape)) {
      if (Object.getOwnPropertyDescriptor(existingShape, key) !== undefined) {
        throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
      }
    }
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
  mirrorProps(newShape, shape);
  return newShape;
}
function safeExtend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to safeExtend: expected a plain object");
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function merge(a, b) {
  if (!b?._zod?.def) {
    throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
  }
  if (a._zod.def.checks?.length) {
    throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
  }
  const newShape = {};
  mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
  mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
  const def = mergeDefs(a._zod.def, {
    shape: newShape,
    get catchall() {
      return b._zod.def.catchall;
    },
    checks: b._zod.def.checks ?? []
  });
  return clone(a, def);
}
function partial(Class, schema, mask, name = "partial") {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
  }
  const selected = mask ? new Set(maskedKeys(schema, mask)) : undefined;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class && ((value, key) => selected && !selected.has(key) ? value : new Class({ type: "optional", innerType: value })));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape, checks: [] }));
}
function required(Class, schema, mask) {
  const selected = mask ? new Set(maskedKeys(schema, mask)) : undefined;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => selected && !selected.has(key) ? value : new Class({ type: "nonoptional", innerType: value }));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
}
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex;i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex;i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a;
    (_a = iss).path ?? (_a.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message) {
  return typeof message === "string" ? message : message?.message;
}
function sizeCaps(defChecks) {
  const caps = [];
  for (const ch of defChecks ?? []) {
    const d = ch._zod.def;
    if (!/_(length|size)$|_equals$/.test(d.check))
      break;
    const max = d.maximum ?? d.length ?? d.size;
    if (max >= 0)
      caps.push([max, ch]);
  }
  return caps;
}
function attachSchema(issues, start, inst) {
  var _a;
  for (let i = start;i < issues.length; i++) {
    (_a = issues[i]).schema ?? (_a.schema = inst);
  }
}
function finalizeIssue(iss, ctx, config) {
  var _a;
  const traits = iss.inst?._zod?.traits;
  if (traits?.has("$ZodType")) {
    if (traits.has("$ZodCheck"))
      (_a = iss).schema ?? (_a.schema = iss.inst);
    else
      iss.schema = iss.inst;
  }
  const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : undefined;
  const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
  const full = {};
  for (const k of Object.keys(iss)) {
    if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
      continue;
    full[k] = iss[k];
  }
  full.path ?? (full.path = []);
  full.message = message;
  if (ctx?.reportInput) {
    full.input = iss.input;
  }
  return full;
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
  const units = str.length;
  if (!highSurrogate.test(str))
    return units;
  let count = units;
  for (let i = 0;i < units - 1; i++) {
    if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
      count--;
      i++;
    }
  }
  return count;
}
function getLengthableOrigin(input) {
  if (Array.isArray(input))
    return "array";
  if (typeof input === "string")
    return "string";
  return "unknown";
}
function parsedType(data) {
  const t = typeof data;
  switch (t) {
    case "number": {
      return Number.isNaN(data) ? "nan" : "number";
    }
    case "object": {
      if (data === null) {
        return "null";
      }
      if (Array.isArray(data)) {
        return "array";
      }
      const obj = data;
      if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) {
        return obj.constructor.name;
      }
    }
  }
  return t;
}
function issue(...args) {
  const [iss, input, inst] = args;
  if (typeof iss === "string") {
    return {
      message: iss,
      code: "custom",
      input,
      inst
    };
  }
  return { ...iss };
}
function members(proto, table) {
  for (const key in table) {
    const desc = Object.getOwnPropertyDescriptor(table, key);
    if (desc.get)
      Object.defineProperty(proto, key, { ...desc, enumerable: false });
    else
      defineBound(proto, key, desc.value);
  }
}
function own(inst, key, value, enumerable = true) {
  Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
  return value;
}
function hide(inst, key, value) {
  return own(inst, key, value, false);
}
// @__NO_SIDE_EFFECTS__
function derived(computes, table) {
  for (const key in computes) {
    const compute = computes[key];
    Object.defineProperty(table, key, {
      configurable: true,
      enumerable: true,
      get() {
        return own(this, key, compute(this));
      },
      set(value) {
        own(this, key, value);
      }
    });
  }
  return table;
}
function defineBound(proto, key, fn) {
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      return this == null ? fn : own(this, key, fn.bind(this));
    },
    set(value) {
      own(this, key, value);
    }
  });
}
function claim(inst, sentinel) {
  const proto = Object.getPrototypeOf(inst);
  return sentinel in proto ? undefined : proto;
}
var installing;
var broke = false;
var breaker = {
  configurable: true,
  get() {
    broke = true;
    return;
  }
};
function defineLazyInternal(inst, key, compute) {
  const proto = Object.getPrototypeOf(inst._zod);
  if (key in proto && installing !== inst._zod) {
    installing = undefined;
    return;
  }
  installing = inst._zod;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      Object.defineProperty(this, key, breaker);
      const outer = broke;
      broke = false;
      try {
        const value = compute(this);
        if (broke)
          delete this[key];
        else
          Object.defineProperty(this, key, { configurable: true, writable: true, value });
        broke = broke || outer;
        return value;
      } catch (err) {
        delete this[key];
        broke = broke || outer;
        throw err;
      }
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, value });
    }
  });
}
function installLazyProp(inst, key, make, enumerable) {
  const proto = claim(inst, key);
  if (!proto)
    return;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const desc = { configurable: true, writable: true, enumerable, value: undefined };
      Object.defineProperty(this, key, desc);
      desc.value = make(this);
      Object.defineProperty(this, key, desc);
      return desc.value;
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
    }
  });
}
var CONSTANT_CATCH = "~constantCatch";
function constantCatch(value) {
  const fn = () => value;
  fn[CONSTANT_CATCH] = true;
  return fn;
}

// node_modules/zod/v4/core/core.js
var _a;
var _zodDesc = { value: undefined, enumerable: false };
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
  const E = _E;
  if (E) {
    const saved = E.stackTraceLimit;
    if (typeof saved === "number") {
      try {
        E.stackTraceLimit = 0;
      } catch {
        _E = null;
        return new Definition;
      }
      try {
        return new Definition;
      } finally {
        E.stackTraceLimit = saved;
      }
    }
  }
  return new Definition;
}
// @__NO_SIDE_EFFECTS__
function $constructor(name, initializer, proto, params) {
  const zodProto = {};
  function Internals(def) {
    this.def = def;
    this.constr = _;
    this.traits = new Set;
  }
  Internals.prototype = zodProto;
  const protoMembers = proto;
  const initialized = protoMembers && new WeakSet;
  function init(inst, def) {
    if (!inst._zod) {
      _zodDesc.value = new Internals(def);
      try {
        Object.defineProperty(inst, "_zod", _zodDesc);
      } finally {
        _zodDesc.value = undefined;
      }
    } else if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
    initializer(inst, def);
    if (initialized) {
      const own = Object.getPrototypeOf(inst);
      const ctorProto = inst._zod.constr.prototype;
      let up = own;
      while (up && up !== ctorProto)
        up = Object.getPrototypeOf(up);
      const target = up ?? own;
      if (!initialized.has(target)) {
        initialized.add(target);
        members(target, protoMembers);
      }
    }
    const proto = _.prototype;
    for (const k in proto) {
      if (!Object.prototype.hasOwnProperty.call(proto, k))
        continue;
      if (!(k in inst)) {
        inst[k] = proto[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;

  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name });
  function _(def) {
    const inst = params?.Parent ? newError(Definition) : this;
    init(inst, def);
    const deferred = inst._zod.deferred;
    if (deferred) {
      for (const fn of deferred) {
        fn();
      }
      inst._zod.deferred = undefined;
    }
    const pp = globalThis.__zod_globalConfig?.postProcessor;
    if (pp)
      pp(inst);
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
class $ZodAsyncError extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
}

class $ZodEncodeError extends Error {
  constructor(name) {
    super(`Encountered unidirectional transform during encode: ${name}`);
    this.name = "ZodEncodeError";
  }
}
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}
// node_modules/zod/v4/core/errors.js
function _getMessage() {
  const internals = this._zod;
  internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
  return internals.message;
}
function _setMessage(value) {
  this._zod.message = value;
}
var _messageDesc = {
  get: _getMessage,
  set: _setMessage,
  enumerable: true,
  configurable: true
};
var _issuesDesc = { value: undefined, enumerable: false };
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  _issuesDesc.value = def;
  Object.defineProperty(inst, "issues", _issuesDesc);
  _issuesDesc.value = undefined;
  Object.defineProperty(inst, "message", _messageDesc);
  const proto = Object.getPrototypeOf(inst);
  if (!_installedToString.has(proto)) {
    _installedToString.add(proto);
    Object.defineProperty(proto, "toString", {
      configurable: true,
      enumerable: false,
      get() {
        const value = () => this.message;
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
      }
    });
  }
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, undefined, {
  Parent: Error
});
function node(obj, key, make) {
  if (!Object.prototype.hasOwnProperty.call(obj, key)) {
    if (key === "__proto__") {
      Object.defineProperty(obj, key, { value: make(), writable: true, enumerable: true, configurable: true });
    } else {
      obj[key] = make();
    }
  }
  return obj[key];
}
function flattenError(error, mapper = (issue) => issue.message) {
  const fieldErrors = {};
  const formErrors = [];
  for (const sub of error.issues) {
    if (sub.path.length > 0) {
      node(fieldErrors, sub.path[0], () => []).push(mapper(sub));
    } else {
      formErrors.push(mapper(sub));
    }
  }
  return { formErrors, fieldErrors };
}
function formatError(error, mapper = (issue) => issue.message) {
  const fieldErrors = { _errors: [] };
  const processError = (error, path = []) => {
    for (const issue of error.issues) {
      if (issue.code === "invalid_union" && issue.errors.length) {
        issue.errors.map((issues) => processError({ issues }, [...path, ...issue.path]));
      } else if (issue.code === "invalid_key") {
        processError({ issues: issue.issues }, [...path, ...issue.path]);
      } else if (issue.code === "invalid_element") {
        processError({ issues: issue.issues }, [...path, ...issue.path]);
      } else {
        const fullpath = [...path, ...issue.path];
        if (fullpath.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < fullpath.length) {
            const el = fullpath[i];
            const terminal = i === fullpath.length - 1;
            if (el === "_errors") {
              if (terminal)
                curr._errors.push(mapper(issue));
              i++;
              continue;
            }
            if (!Object.prototype.hasOwnProperty.call(curr, el)) {
              Object.defineProperty(curr, el, {
                value: { _errors: [] },
                enumerable: true,
                writable: true,
                configurable: true
              });
            }
            const node = curr[el];
            if (terminal) {
              node._errors.push(mapper(issue));
            }
            curr = node;
            i++;
          }
        }
      }
    }
  };
  processError(error);
  return fieldErrors;
}

// node_modules/zod/v4/core/parse.js
function finalizeParams(callee, params) {
  return { callee: params?.callee ?? callee, Err: params?.Err };
}
var _parse = (_Err) => {
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise) {
      throw new $ZodAsyncError;
    }
    if (result.issues.length) {
      const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, _params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var _parseAsync = (_Err) => {
  const fn = async (schema, value, _ctx, params) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    if (result.issues.length) {
      const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError;
  }
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
function failure(Err, issues, ctx) {
  let error;
  return {
    success: false,
    get error() {
      if (!error) {
        error = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
        issues = undefined;
        ctx = undefined;
      }
      return error;
    },
    set error(e) {
      error = e;
      issues = undefined;
      ctx = undefined;
    }
  };
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var COMPILE_INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
var COMPILE_FALLBACK = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
var validate = (schema, value, _ctx) => {
  const validator = schema._zod.bag.validator;
  if (validator !== undefined) {
    if (validator(value) !== COMPILE_INVALID)
      return true;
    if (validator.definite === true && _ctx === undefined)
      return false;
  }
  return validateFallback(schema, value, _ctx);
};
function validateFallback(schema, value, _ctx) {
  const ctx = _ctx ? { ..._ctx, async: false, abortEarly: true } : { async: false, abortEarly: true };
  const fallbackRun = schema._zod.bag.fallbackRun;
  let result;
  if (fallbackRun) {
    ctx[COMPILE_FALLBACK] = true;
    result = fallbackRun({ value, issues: [] }, ctx);
  } else {
    result = schema._zod.run({ value, issues: [] }, ctx);
  }
  if (result instanceof Promise) {
    throw new $ZodAsyncError;
  }
  return result.issues.length === 0;
}
var validateAsync = async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true, abortEarly: true } : { async: true, abortEarly: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length === 0;
};
var _encode = (_Err) => {
  const parse = _parse(_Err);
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return parse(schema, value, ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _decode = (_Err) => {
  const parse = _parse(_Err);
  const fn = (schema, value, _ctx, _params) => {
    return parse(schema, value, _ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _encodeAsync = (_Err) => {
  const parseAsync = _parseAsync(_Err);
  const fn = async (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return await parseAsync(schema, value, ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _decodeAsync = (_Err) => {
  const parseAsync = _parseAsync(_Err);
  const fn = async (schema, value, _ctx, _params) => {
    return await parseAsync(schema, value, _ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _safeEncode = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParse(_Err)(schema, value, ctx);
};
var _safeDecode = (_Err) => (schema, value, _ctx) => {
  return _safeParse(_Err)(schema, value, _ctx);
};
var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParseAsync(_Err)(schema, value, ctx);
};
var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
  return _safeParseAsync(_Err)(schema, value, _ctx);
};
// node_modules/zod/v4/core/regexes.js
var cuid = /^[cC][0-9a-z]{6,}$/;
var cuid2 = /^[0-9a-z]+$/;
var ulid = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
var xid = /^[0-9a-vA-V]{20}$/;
var ksuid = /^[A-Za-z0-9]{27}$/;
var nanoid = /^[a-zA-Z0-9_-]{21}$/;
function nanoidOfLength(length) {
  return new RegExp(`^[a-zA-Z0-9_-]{${length}}$`);
}
var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
var uuid = (version) => {
  if (!version)
    return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
  return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
var email = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
var _emoji = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
function emoji() {
  return new RegExp(_emoji, "u");
}
var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
var base64url = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/;
var httpProtocol = /^https?$/;
var e164 = /^\+[1-9]\d{6,14}$/;
var dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
function anchor(source) {
  return new RegExp(`^${source}$`);
}
var date = /* @__PURE__ */ anchor(dateSource);
function timeSource(args) {
  const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
  const regex = typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : args.seconds ? `${hhmm}:[0-5]\\d(?:\\.\\d+)?` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
  return regex;
}
function time(args) {
  return new RegExp(`^${timeSource(args)}$`);
}
function datetime(args) {
  const opts = ["Z"];
  if (args.offset)
    opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
  const qualified = `${timeSource({ precision: args.precision, seconds: true })}(?:${opts.join("|")})`;
  const timeRegex = args.local ? `${qualified}|${timeSource({ precision: args.precision })}` : qualified;
  return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
var anyString = /^[\s\S]{0,}$/;
var bigint = /^-?\d+n?$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;
var lowercase = /^[^A-Z]*$/;
var uppercase = /^[^a-z]*$/;

// node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a = inst._zod).onattach ?? (_a.onattach = []);
});
var _whenHasLength = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.length !== undefined;
};
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMultipleOf = /* @__PURE__ */ $constructor("$ZodCheckMultipleOf", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    if (typeof payload.value !== typeof def.value)
      throw new Error("Cannot mix number and bigint in multiple_of check.");
    const isMultiple = typeof payload.value === "bigint" ? def.value !== BigInt(0) && payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0;
    if (isMultiple)
      return;
    payload.issues.push({
      origin: typeof payload.value,
      code: "not_multiple_of",
      divisor: def.value,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input = payload.value;
    if (isInt) {
      if (!Number.isInteger(input)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input)) {
        if (input > 0) {
          payload.issues.push({
            input,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input < minimum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input > maximum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a;
  $ZodCheck.init(inst, def);
  (_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units > def.maximum ? codePointLength(input) : units;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a;
  $ZodCheck.init(inst, def);
  (_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLengthEquals = /* @__PURE__ */ $constructor("$ZodCheckLengthEquals", (inst, def) => {
  var _a;
  $ZodCheck.init(inst, def);
  (_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.length && units <= def.length * 2 ? codePointLength(input) : units;
    if (length === def.length)
      return;
    const origin = getLengthableOrigin(input);
    const tooBig = length > def.length;
    payload.issues.push({
      origin,
      ...tooBig ? { code: "too_big", maximum: def.length } : { code: "too_small", minimum: def.length },
      inclusive: true,
      exact: true,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a, _b;
  $ZodCheck.init(inst, def);
  if (def.pattern)
    (_a = inst._zod).check ?? (_a.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {});
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLowerCase = /* @__PURE__ */ $constructor("$ZodCheckLowerCase", (inst, def) => {
  def.pattern ?? (def.pattern = lowercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckUpperCase = /* @__PURE__ */ $constructor("$ZodCheckUpperCase", (inst, def) => {
  def.pattern ?? (def.pattern = uppercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckIncludes = /* @__PURE__ */ $constructor("$ZodCheckIncludes", (inst, def) => {
  $ZodCheck.init(inst, def);
  const escapedRegex = escapeRegex(def.includes);
  const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position},}${escapedRegex}` : escapedRegex);
  def.pattern = pattern;
  inst._zod.check = (payload) => {
    if (payload.value.includes(def.includes, def.position))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "includes",
      includes: def.includes,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStartsWith = /* @__PURE__ */ $constructor("$ZodCheckStartsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.check = (payload) => {
    if (payload.value.startsWith(def.prefix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "starts_with",
      prefix: def.prefix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckEndsWith = /* @__PURE__ */ $constructor("$ZodCheckEndsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.check = (payload) => {
    if (payload.value.endsWith(def.suffix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "ends_with",
      suffix: def.suffix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckOverwrite = /* @__PURE__ */ $constructor("$ZodCheckOverwrite", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    payload.value = def.tx(payload.value);
  };
});

// node_modules/zod/v4/core/doc.js
class Doc {
  constructor(args = [], closed = {}) {
    this.content = [];
    this.indent = 0;
    this.args = args;
    this.closed = closed;
  }
  indented(fn) {
    this.indent += 1;
    try {
      fn(this);
    } finally {
      this.indent -= 1;
    }
  }
  write(arg) {
    if (typeof arg === "function") {
      arg(this, { execution: "sync" });
      arg(this, { execution: "async" });
      return;
    }
    const content = arg;
    const lines = content.split(`
`).filter((x) => x);
    const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
    const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
    for (const line of dedented) {
      this.content.push(line);
    }
  }
  compile() {
    const F = Function;
    const content = this?.content ?? [``];
    const factory = new F(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {
${content.join(`
`)}
};`);
    return factory(...Object.values(this.closed));
  }
}

// node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 6,
  patch: 7
};

// node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const defChecks = inst._zod.def.checks;
  const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a = inst._zod).deferred ?? (_a.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks, ctx) => {
      if (payload.memo)
        return payload;
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError;
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          attachSchema(payload.issues, currLen, inst);
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError;
        return checkResult.then((checkResult) => inst._zod.parse(checkResult, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary) => {
            return handleCanaryResult(canary, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result = inst._zod.parse(payload, ctx);
      if (result instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError;
        return result.then((result) => runChecks(result, checks, ctx));
      }
      return runChecks(result, checks, ctx);
    };
  }
}, {
  get "~standard"() {
    return hide(this, "~standard", standardProps(this));
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  }
});
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync2(inst, value) {
  const ctx = { async: true };
  return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
}
function standardProps(inst) {
  return {
    validate: (value) => {
      const ctx = { async: false };
      try {
        const r = inst._zod.run({ value, issues: [] }, ctx);
        if (!(r instanceof Promise))
          return toStandardResult(r, ctx);
      } catch (_) {}
      return validateAsync2(inst, value);
    },
    vendor: "zod",
    version: 1
  };
}
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = def.pattern ?? anyString;
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_) {}
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodStringFormat = /* @__PURE__ */ $constructor("$ZodStringFormat", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  $ZodString.init(inst, def);
});
var $ZodGUID = /* @__PURE__ */ $constructor("$ZodGUID", (inst, def) => {
  def.pattern ?? (def.pattern = guid);
  $ZodStringFormat.init(inst, def);
});
var $ZodUUID = /* @__PURE__ */ $constructor("$ZodUUID", (inst, def) => {
  if (def.version) {
    const versionMap = {
      v1: 1,
      v2: 2,
      v3: 3,
      v4: 4,
      v5: 5,
      v6: 6,
      v7: 7,
      v8: 8
    };
    const v = versionMap[def.version];
    if (v === undefined)
      throw new Error(`Invalid UUID version: "${def.version}"`);
    def.pattern ?? (def.pattern = uuid(v));
  } else
    def.pattern ?? (def.pattern = uuid());
  $ZodStringFormat.init(inst, def);
});
var $ZodEmail = /* @__PURE__ */ $constructor("$ZodEmail", (inst, def) => {
  def.pattern ?? (def.pattern = email);
  $ZodStringFormat.init(inst, def);
});
var URL_BAD_FORMAT = 1;
var URL_UNPARSEABLE = 2;
function canParseURL(input) {
  try {
    if (typeof URL !== "undefined" && typeof URL.canParse === "function")
      return URL.canParse(input);
    new URL(input);
    return true;
  } catch {
    return false;
  }
}
function validateURL(trimmed, def) {
  if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
    return canParseURL(trimmed) || URL_UNPARSEABLE;
  }
  return parseURLObject(trimmed, def);
}
function parseURLObject(trimmed, def) {
  if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) {
    return URL_BAD_FORMAT;
  }
  try {
    if (typeof URL !== "undefined") {
      const URLStatic = URL;
      if (typeof URLStatic.parse === "function")
        return URLStatic.parse(trimmed) ?? URL_UNPARSEABLE;
    }
    return new URL(trimmed);
  } catch {
    return URL_UNPARSEABLE;
  }
}
var asciiTabOrNewline = /[\t\n\r]/g;
function stripTabAndNewline(value) {
  return value.replace(asciiTabOrNewline, "");
}
function urlHostnameOk(url, hostname) {
  hostname.lastIndex = 0;
  return hostname.test(url.hostname);
}
function urlProtocolOk(url, protocol) {
  protocol.lastIndex = 0;
  return protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol);
}
var $ZodURL = /* @__PURE__ */ $constructor("$ZodURL", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    try {
      const trimmed = payload.value.trim();
      const url = validateURL(trimmed, def);
      if (url === URL_BAD_FORMAT) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid URL format",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url === URL_UNPARSEABLE) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url === true) {
        payload.value = stripTabAndNewline(trimmed);
        return;
      }
      if (def.hostname && !urlHostnameOk(url, def.hostname)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid hostname",
          pattern: def.hostname.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      if (def.protocol && !urlProtocolOk(url, def.protocol)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid protocol",
          pattern: def.protocol.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      payload.value = def.normalize ? url.href : stripTabAndNewline(trimmed);
      return;
    } catch (_) {
      payload.issues.push({
        code: "invalid_format",
        format: "url",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodEmoji = /* @__PURE__ */ $constructor("$ZodEmoji", (inst, def) => {
  def.pattern ?? (def.pattern = emoji());
  $ZodStringFormat.init(inst, def);
});
var $ZodNanoID = /* @__PURE__ */ $constructor("$ZodNanoID", (inst, def) => {
  if (def.length !== undefined && (!Number.isInteger(def.length) || def.length < 1))
    throw new Error(`Invalid nanoid length: ${def.length}`);
  def.pattern ?? (def.pattern = def.length === undefined ? nanoid : nanoidOfLength(def.length));
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID = /* @__PURE__ */ $constructor("$ZodCUID", (inst, def) => {
  def.pattern ?? (def.pattern = cuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID2 = /* @__PURE__ */ $constructor("$ZodCUID2", (inst, def) => {
  def.pattern ?? (def.pattern = cuid2);
  $ZodStringFormat.init(inst, def);
});
var $ZodULID = /* @__PURE__ */ $constructor("$ZodULID", (inst, def) => {
  def.pattern ?? (def.pattern = ulid);
  $ZodStringFormat.init(inst, def);
});
var $ZodXID = /* @__PURE__ */ $constructor("$ZodXID", (inst, def) => {
  def.pattern ?? (def.pattern = xid);
  $ZodStringFormat.init(inst, def);
});
var $ZodKSUID = /* @__PURE__ */ $constructor("$ZodKSUID", (inst, def) => {
  def.pattern ?? (def.pattern = ksuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodISODateTime = /* @__PURE__ */ $constructor("$ZodISODateTime", (inst, def) => {
  def.pattern ?? (def.pattern = datetime(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODate = /* @__PURE__ */ $constructor("$ZodISODate", (inst, def) => {
  def.pattern ?? (def.pattern = date);
  $ZodStringFormat.init(inst, def);
});
var $ZodISOTime = /* @__PURE__ */ $constructor("$ZodISOTime", (inst, def) => {
  def.pattern ?? (def.pattern = time(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODuration = /* @__PURE__ */ $constructor("$ZodISODuration", (inst, def) => {
  def.pattern ?? (def.pattern = duration);
  $ZodStringFormat.init(inst, def);
});
var $ZodIPv4 = /* @__PURE__ */ $constructor("$ZodIPv4", (inst, def) => {
  def.pattern ?? (def.pattern = ipv4);
  $ZodStringFormat.init(inst, def);
});
var ipv6Alphabet = /^[0-9a-fA-F:.]+$/;
function isValidIPv6(value) {
  if (!ipv6Alphabet.test(value))
    return false;
  return canParseURL(`http://[${value}]`);
}
var $ZodIPv6 = /* @__PURE__ */ $constructor("$ZodIPv6", (inst, def) => {
  def.pattern ?? (def.pattern = ipv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (!isValidIPv6(payload.value)) {
      payload.issues.push({
        code: "invalid_format",
        format: "ipv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCIDRv4 = /* @__PURE__ */ $constructor("$ZodCIDRv4", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv4);
  $ZodStringFormat.init(inst, def);
});
function isValidCIDRv6(value) {
  const parts = value.split("/");
  if (parts.length !== 2)
    return false;
  const [address, prefix] = parts;
  if (!prefix)
    return false;
  const prefixNum = Number(prefix);
  if (`${prefixNum}` !== prefix)
    return false;
  if (prefixNum < 0 || prefixNum > 128)
    return false;
  return isValidIPv6(address);
}
var $ZodCIDRv6 = /* @__PURE__ */ $constructor("$ZodCIDRv6", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (!isValidCIDRv6(payload.value)) {
      payload.issues.push({
        code: "invalid_format",
        format: "cidrv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
function isValidBase64(data) {
  if (data === "")
    return true;
  if (/\s/.test(data))
    return false;
  if (data.length % 4 !== 0)
    return false;
  try {
    atob(data);
    return true;
  } catch {
    return false;
  }
}
var base64Charset = /^[0-9a-zA-Z+/]*={0,2}$/;
var $ZodBase64 = /* @__PURE__ */ $constructor("$ZodBase64", (inst, def) => {
  def.pattern ?? (def.pattern = base64Charset);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidBase64(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var base64urlCharset = /^[A-Za-z0-9_-]*$/;
function isValidBase64URL(data) {
  if (!base64urlCharset.test(data))
    return false;
  const base64 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return isValidBase64(padded);
}
var $ZodBase64URL = /* @__PURE__ */ $constructor("$ZodBase64URL", (inst, def) => {
  def.pattern ?? (def.pattern = base64urlCharset);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidBase64URL(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64url",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodE164 = /* @__PURE__ */ $constructor("$ZodE164", (inst, def) => {
  def.pattern ?? (def.pattern = e164);
  $ZodStringFormat.init(inst, def);
});
function isValidJWT(token, algorithm = null) {
  try {
    const tokensParts = token.split(".");
    if (tokensParts.length !== 3)
      return false;
    const [header] = tokensParts;
    if (!header)
      return false;
    const parsedHeader = JSON.parse(atob(header));
    if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT")
      return false;
    if (!parsedHeader.alg)
      return false;
    if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm))
      return false;
    return true;
  } catch {
    return false;
  }
}
var $ZodJWT = /* @__PURE__ */ $constructor("$ZodJWT", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidJWT(payload.value, def.alg))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "jwt",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {}
    const input = payload.value;
    if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
      return payload;
    }
    const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : undefined : undefined;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {}
    const input = payload.value;
    if (typeof input === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input,
      inst
    });
    return payload;
  };
});
var $ZodBigInt = /* @__PURE__ */ $constructor("$ZodBigInt", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = bigint;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = BigInt(payload.value);
      } catch (_) {}
    if (typeof payload.value === "bigint")
      return payload;
    payload.issues.push({
      expected: "bigint",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
var $ZodNever = /* @__PURE__ */ $constructor("$ZodNever", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    payload.issues.push({
      expected: "never",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodDate = /* @__PURE__ */ $constructor("$ZodDate", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce) {
      try {
        payload.value = new Date(payload.value);
      } catch (_err) {}
    }
    const input = payload.value;
    const isDate = input instanceof Date;
    const isValidDate = isDate && !Number.isNaN(input.getTime());
    if (isValidDate)
      return payload;
    payload.issues.push({
      expected: "date",
      code: "invalid_type",
      input,
      ...isDate ? { received: "Invalid Date" } : {},
      inst
    });
    return payload;
  };
});
function capSize(inst, size) {
  const caps = sizeCaps(inst._zod.def.checks);
  if (!caps.length)
    return;
  const cap = Math.min(...caps.map((c) => c[0]));
  const parse = inst._zod.parse;
  inst._zod.parse = (payload, ctx) => {
    const n = size(payload.value);
    if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
      for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
        if (n > max && ch._zod.def.when(payload)) {
          const start = payload.issues.length;
          ch._zod.check(payload);
          payload.issues[start].continue = false;
          attachSchema(payload.issues, start, inst);
          return payload;
        }
      }
    }
    return parse(payload, ctx);
  };
}
var arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
    const proms = [];
    const abortEarly = ctx?.abortEarly;
    for (let i = 0;i < input.length; i++) {
      const item = input[i];
      const result = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result) => handleArrayResult(result, payload, i)));
      } else {
        handleArrayResult(result, payload, i);
        if (abortEarly && result.issues.length !== 0 && aborted(result))
          break;
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
  capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input, optin, optout) {
  const isPresent = key in input;
  const isOptionalOut = optout === "optional";
  if (!isPresent && isOptionalOut && optin === "optional") {
    return;
  }
  if (result.issues.length) {
    if (optin !== undefined && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result.issues));
  }
  if (!isPresent && optin === undefined) {
    if (!result.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: undefined,
        path: [key]
      });
    }
    return;
  }
  if (result.value === undefined) {
    if (isPresent || optin === "defaulted" && !isOptionalOut) {
      final.value[key] = undefined;
    }
  } else {
    final.value[key] = result.value;
  }
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  const ownSymbols = Object.getOwnPropertySymbols(def.shape);
  const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  for (const k of allKeys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    allKeys,
    symbolKeys,
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const optin = _catchall.optin;
  const optout = _catchall.optout;
  let seen = 0;
  for (const key in input) {
    if (abortEarly && payload.issues.length !== seen) {
      if (aborted(payload, seen))
        break;
      seen = payload.issues.length;
    }
    if (keySet.has(key))
      continue;
    if (key === "__proto__") {
      if (t === "never")
        unrecognized.push(key);
      continue;
    }
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, optin, optout)));
    } else {
      handlePropertyResult(r, payload, key, input, optin, optout);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input,
      inst,
      continue: true
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  const sh = desc?.get ? desc.get.raw : def.shape ?? {};
  if (sh) {
    const get = () => {
      const newSh = { ...sh };
      Object.defineProperty(def, "shape", { value: newSh });
      get.raw = newSh;
      return newSh;
    };
    get.raw = sh;
    Object.defineProperty(def, "shape", { get });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazyInternal(inst, "propValues", (zod) => {
    const shape = zod.def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
          assignProp(propValues, key, new Set);
        }
        for (const v of field.values)
          propValues[key].add(v);
        if (field.optin !== undefined)
          propValues[key].add(undefined);
      }
    }
    return propValues;
  });
  const isObject2 = isObject;
  const catchall = def.catchall;
  let value;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
    const proms = [];
    const shape = value.shape;
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const key of value.allKeys) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (key === "__proto__")
        continue;
      const el = shape[key];
      const optin = el._zod.optin;
      const optout = el._zod.optout;
      const r = el._zod.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input, optin, optout);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
  };
});
var $ZodObjectJIT = /* @__PURE__ */ $constructor("$ZodObjectJIT", (inst, def) => {
  $ZodObject.init(inst, def);
  const superParse = inst._zod.parse;
  const _normalized = cached(() => normalizeDef(def));
  const memo = globalConfig.memoizer;
  const generateFastpass = (shape) => {
    const normalized = _normalized.value;
    const syms = normalized.symbolKeys;
    const doc = new Doc(["payload", "ctx"], { shape, inst, memo, syms });
    const parseStr = (k) => `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
    const prefixStr = (id, k) => `
          let ${id}_ab = false;
          for (let i = 0; i < ${id}.issues.length; i++) {
            const iss = ${id}.issues[i];
            iss.path = iss.path ? [${k}, ...iss.path] : [${k}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${id}_ab = true;
          }
          if (${id}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
    doc.write(`const input = payload.value;`);
    const ids = Object.create(null);
    let counter = 0;
    for (const key of normalized.allKeys) {
      ids[key] = `key_${counter++}`;
    }
    doc.write(memo ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
    for (const key of normalized.allKeys) {
      if (key === "__proto__")
        continue;
      const id = ids[key];
      const k = typeof key === "symbol" ? `syms[${syms.indexOf(key)}]` : esc(key);
      const isPresent = `${k} in input`;
      const schema = shape[key];
      const optin = schema?._zod?.optin;
      const isOptionalIn = optin !== undefined;
      const isOptionalOut = schema?._zod?.optout === "optional";
      doc.write(`const ${id} = ${parseStr(k)};`);
      if (isOptionalIn && isOptionalOut) {
        const assign = optin === "optional" ? `${id}_present` : `${id}.value !== undefined || ${id}_present`;
        doc.write(`
        const ${id}_present = ${isPresent};
        if (!${id}.issues.length || ${id}_present) {
          if (${id}.issues.length) {${prefixStr(id, k)}
          }

          if (${assign}) {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
      } else if (!isOptionalIn) {
        doc.write(`
        const ${id}_present = ${isPresent};
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${id}_present) {
          newResult[${k}] = ${id}.value;
        }

      `);
      } else {
        doc.write(`
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
      `);
        if (optin === "defaulted") {
          doc.write(`newResult[${k}] = ${id}.value;`);
        } else {
          doc.write(`
        if (${id}.value !== undefined || ${isPresent}) {
          newResult[${k}] = ${id}.value;
        }
      `);
        }
      }
    }
    doc.write(`payload.value = newResult;`);
    doc.write(`return payload;`);
    return doc.compile();
  };
  let fastpass;
  const isObject2 = isObject;
  const jit = !globalConfig.jitless;
  const allowsEval2 = allowsEval;
  const fastEnabled = jit && allowsEval2.value;
  const catchall = def.catchall;
  let value;
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
      if (!fastpass)
        fastpass = generateFastpass(def.shape);
      payload = fastpass(payload, ctx);
      if (!catchall)
        return payload;
      return handleCatchall([], input, payload, ctx, value, inst, ctx?.abortEarly === true);
    }
    return superParse(payload, ctx);
  };
});
function handleUnionResults(results, final, inst, ctx) {
  for (const result of results) {
    if (result.issues.length === 0) {
      final.value = result.value;
      return final;
    }
  }
  const nonaborted = results.filter((r) => !aborted(r));
  if (nonaborted.length === 1) {
    final.value = nonaborted[0].value;
    return nonaborted[0];
  }
  final.issues.push({
    code: "invalid_union",
    input: final.value,
    inst,
    errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  });
  return final;
}
var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== undefined) ? "optional" : undefined);
  defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : undefined);
  defineLazyInternal(inst, "values", (zod) => {
    if (zod.def.options.every((o) => o._zod.values)) {
      return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
    }
    return;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    if (zod.def.options.every((o) => o._zod.pattern)) {
      const patterns = zod.def.options.map((o) => o._zod.pattern);
      return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
    }
    return;
  });
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        results.push(result);
        async = true;
      } else {
        if (result.issues.length === 0)
          return result;
        results.push(result);
      }
    }
    if (!async)
      return handleUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results) => {
      return handleUnionResults(results, payload, inst, ctx);
    });
  };
});
function discriminatorMap(def) {
  const map = new Map;
  for (const option of def.options) {
    const values = option._zod.propValues?.[def.discriminator];
    if (!values || values.size === 0)
      throw new Error(`Invalid discriminated union option at index "${def.options.indexOf(option)}"`);
    for (const value of values) {
      if (map.has(value)) {
        if (value !== undefined)
          throw new Error(`Duplicate discriminator value "${String(value)}"`);
        map.set(value, null);
      } else {
        map.set(value, option);
      }
    }
  }
  return map;
}
var $ZodDiscriminatedUnion = /* @__PURE__ */ $constructor("$ZodDiscriminatedUnion", (inst, def) => {
  def.inclusive = false;
  $ZodUnion.init(inst, def);
  const _super = inst._zod.parse;
  defineLazyInternal(inst, "propValues", (zod) => {
    const propValues = {};
    let undefinedCount = 0;
    for (const option of zod.def.options) {
      const pv = option._zod.propValues;
      if (!pv || Object.keys(pv).length === 0)
        throw new Error(`Invalid discriminated union option at index "${zod.def.options.indexOf(option)}"`);
      if (pv[zod.def.discriminator]?.has(undefined))
        undefinedCount++;
      for (const [k, v] of Object.entries(pv)) {
        if (!Object.prototype.hasOwnProperty.call(propValues, k)) {
          assignProp(propValues, k, new Set);
        }
        for (const val of v) {
          propValues[k].add(val);
        }
      }
    }
    if (!zod.def.unionFallback && undefinedCount > 1)
      propValues[zod.def.discriminator]?.delete(undefined);
    return propValues;
  });
  def.options.forEach((option, i) => {
    const propShape = rawShape(option._zod.def);
    if (propShape && !Object.prototype.hasOwnProperty.call(propShape, def.discriminator)) {
      throw new Error(`Invalid discriminated union option at index "${i}"`);
    }
  });
  const disc = cached(() => discriminatorMap(def));
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!isObject(input)) {
      payload.issues.push({
        code: "invalid_type",
        expected: "object",
        input,
        inst
      });
      return payload;
    }
    const value = input?.[def.discriminator];
    const opt = disc.value.get(value);
    if (opt && (value !== undefined || ctx.direction !== "backward")) {
      return opt._zod.run(payload, ctx);
    }
    if (def.unionFallback || ctx.direction === "backward") {
      return _super(payload, ctx);
    }
    payload.issues.push({
      code: "invalid_union",
      errors: [],
      note: "No matching discriminator",
      discriminator: def.discriminator,
      options: Array.from(disc.value.keys()).filter((value) => disc.value.get(value) !== null),
      input,
      path: [def.discriminator],
      inst
    });
    return payload;
  };
});
var $ZodIntersection = /* @__PURE__ */ $constructor("$ZodIntersection", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    const left = def.left._zod.run({ value: input, issues: [] }, ctx);
    const right = def.right._zod.run({ value: input, issues: [] }, ctx);
    const async = left instanceof Promise || right instanceof Promise;
    if (async) {
      return Promise.all([left, right]).then(([left, right]) => {
        return handleIntersectionResults(payload, left, right);
      });
    }
    return handleIntersectionResults(payload, left, right);
  };
});
function mergeValues(a, b) {
  if (a === b) {
    return { valid: true, data: a };
  }
  if (a instanceof Date && b instanceof Date && +a === +b) {
    return { valid: true, data: a };
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const bKeys = Object.keys(b);
    const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    if (Object.prototype.hasOwnProperty.call(newObj, "__proto__"))
      delete newObj.__proto__;
    for (const key of sharedKeys) {
      if (key === "__proto__")
        continue;
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
        };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return { valid: false, mergeErrorPath: [] };
    }
    const newArray = [];
    for (let index = 0;index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
        };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  }
  return { valid: false, mergeErrorPath: [] };
}
function handleIntersectionResults(result, left, right) {
  const unrecKeys = new Map;
  let unrecIssue;
  const keyIssues = new Map;
  const collect = (iss, side) => {
    let keys;
    if (iss.code === "unrecognized_keys" && !iss.path?.length) {
      unrecIssue ?? (unrecIssue = iss);
      keys = iss.keys;
    } else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
      const k = String(iss.path[0]);
      if (!keyIssues.has(k))
        keyIssues.set(k, iss);
      keys = [k];
    } else {
      return false;
    }
    for (const k of keys) {
      if (!unrecKeys.has(k))
        unrecKeys.set(k, {});
      unrecKeys.get(k)[side] = true;
    }
    return true;
  };
  for (const iss of left.issues) {
    if (!collect(iss, "l"))
      result.issues.push(iss);
  }
  for (const iss of right.issues) {
    if (!collect(iss, "r"))
      result.issues.push(iss);
  }
  const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
  if (bothKeys.length) {
    const aggregated = unrecIssue ? bothKeys.filter((k) => unrecIssue.keys.includes(k)) : [];
    if (aggregated.length)
      result.issues.push({ ...unrecIssue, keys: aggregated });
    for (const k of bothKeys) {
      if (!aggregated.includes(k) && keyIssues.has(k))
        result.issues.push(keyIssues.get(k));
    }
  }
  const merged = mergeValues(left.value, right.value);
  if (!merged.valid) {
    if (aborted(result))
      return result;
    throw new Error(`Unmergable intersection. Error path: ` + `${JSON.stringify(merged.mergeErrorPath)}`);
  }
  result.value = merged.data;
  return result;
}
var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
  $ZodType.init(inst, def);
  const values = getEnumValues(def.entries);
  const valuesSet = new Set(values);
  inst._zod.values = valuesSet;
  defineLazyInternal(inst, "pattern", (zod) => {
    const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
    return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (valuesSet.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodLiteral = /* @__PURE__ */ $constructor("$ZodLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  const values = new Set(def.values);
  inst._zod.values = values;
  defineLazyInternal(inst, "pattern", (zod) => {
    const vals = zod.def.values;
    return new RegExp(vals.length ? `^(${vals.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (values.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values: def.values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodTransform = /* @__PURE__ */ $constructor("$ZodTransform", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  globalConfig.memoizer?.guard(inst);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    const _out = def.transform(payload.value, payload);
    if (ctx.async) {
      const output = _out instanceof Promise ? _out : Promise.resolve(_out);
      return output.then((output) => {
        payload.value = output;
        return payload;
      });
    }
    if (_out instanceof Promise) {
      throw new $ZodAsyncError;
    }
    payload.value = _out;
    return payload;
  };
});
function handleOptionalResult(payload, result) {
  payload.value = result.issues.length ? undefined : result.value;
  return payload;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  inst._zod.optout = "optional";
  defineLazyInternal(inst, "values", (zod) => {
    const values = zod.def.innerType._zod.values;
    return values ? new Set([...values, undefined]) : undefined;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : undefined;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === undefined) {
      if (def.innerType._zod.optin !== "defaulted")
        return payload;
      const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result instanceof Promise)
        return result.then((result) => handleOptionalResult(payload, result));
      return handleOptionalResult(payload, result);
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodExactOptional = /* @__PURE__ */ $constructor("$ZodExactOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  defineLazyInternal(inst, "pattern", (zod) => zod.def.innerType._zod.pattern);
  inst._zod.parse = (payload, ctx) => {
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : undefined;
  });
  defineLazyInternal(inst, "values", (zod) => {
    return zod.def.innerType._zod.values ? new Set([...zod.def.innerType._zod.values, null]) : undefined;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodDefault = /* @__PURE__ */ $constructor("$ZodDefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === undefined) {
      payload.value = def.defaultValue;
      return payload;
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result) => handleDefaultResult(result, def));
    }
    return handleDefaultResult(result, def);
  };
});
function handleDefaultResult(payload, def) {
  if (payload.value === undefined) {
    payload.value = def.defaultValue;
  }
  return payload;
}
var $ZodPrefault = /* @__PURE__ */ $constructor("$ZodPrefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === undefined) {
      payload.value = def.defaultValue;
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNonOptional = /* @__PURE__ */ $constructor("$ZodNonOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => {
    const v = zod.def.innerType._zod.values;
    return v ? new Set([...v].filter((x) => x !== undefined)) : undefined;
  });
  inst._zod.parse = (payload, ctx) => {
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result) => handleNonOptionalResult(result, inst));
    }
    return handleNonOptionalResult(result, inst);
  };
});
function handleNonOptionalResult(payload, inst) {
  if (!payload.issues.length && payload.value === undefined) {
    payload.issues.push({
      code: "invalid_type",
      expected: "nonoptional",
      input: payload.value,
      inst
    });
  }
  return payload;
}
function handleCatchResult(payload, result, def, ctx) {
  if (!result.issues.length) {
    payload.value = result.value;
    if (result.memo)
      payload.memo = true;
    return payload;
  }
  payload.value = def.catchValue({
    ...result,
    value: payload.value,
    error: {
      issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config()))
    },
    input: payload.value
  });
  return payload;
}
var $ZodCatch = /* @__PURE__ */ $constructor("$ZodCatch", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
    if (result instanceof Promise) {
      return result.then((result) => handleCatchResult(payload, result, def, ctx));
    }
    return handleCatchResult(payload, result, def, ctx);
  };
});
var $ZodPipe = /* @__PURE__ */ $constructor("$ZodPipe", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      const right = def.out._zod.run(payload, ctx);
      if (right instanceof Promise) {
        return right.then((right) => handlePipeResult(right, def.in, ctx));
      }
      return handlePipeResult(right, def.in, ctx);
    }
    const left = def.in._zod.run(payload, ctx);
    if (left instanceof Promise) {
      return left.then((left) => handlePipeResult(left, def.out, ctx));
    }
    return handlePipeResult(left, def.out, ctx);
  };
});
function handlePipeResult(left, next, ctx) {
  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
    left.aborted = true;
    return left;
  }
  return next._zod.run({ value: left.value, issues: left.issues }, ctx);
}
var $ZodReadonly = /* @__PURE__ */ $constructor("$ZodReadonly", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.innerType._zod.propValues);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType?._zod?.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType?._zod?.optout);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then(handleReadonlyResult);
    }
    return handleReadonlyResult(result);
  };
});
function handleReadonlyResult(payload) {
  if (!payload.memo)
    payload.value = Object.freeze(payload.value);
  return payload;
}
var $ZodCustom = /* @__PURE__ */ $constructor("$ZodCustom", (inst, def) => {
  $ZodCheck.init(inst, def);
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _) => {
    return payload;
  };
  inst._zod.check = (payload) => {
    const input = payload.value;
    const r = def.fn(input);
    if (r instanceof Promise) {
      return r.then((r) => handleRefineResult(r, payload, input, inst));
    }
    handleRefineResult(r, payload, input, inst);
    return;
  };
});
function handleRefineResult(result, payload, input, inst) {
  if (!result) {
    const _iss = {
      code: "custom",
      input,
      inst,
      path: [...inst._zod.def.path ?? []],
      continue: !inst._zod.def.abort
    };
    if (inst._zod.def.params)
      _iss.params = inst._zod.def.params;
    payload.issues.push(issue(_iss));
  }
}
// node_modules/zod/v4/core/memoizer.js
class $ZodCyclicError extends Error {
  constructor() {
    super(`Cannot parse a reference cycle that closes through a transform`);
    this.name = "ZodCyclicError";
  }
}
var STATE = "~memo";
var NO_ISSUES = [];
function isRef(value) {
  return value !== null && typeof value === "object";
}
function cloneIssues(issues) {
  return issues.map((iss) => iss.path ? { ...iss, path: iss.path.slice() } : { ...iss });
}
var recursive = /* @__PURE__ */ new WeakMap;
var NONE = 0;
var ASSUMED = 1;
var PROVEN = 2;
function isRecursive(inst, stack, resolve) {
  const cached = recursive.get(inst);
  if (cached !== undefined)
    return cached ? PROVEN : NONE;
  if (stack.has(inst))
    return PROVEN;
  stack.add(inst);
  let result = NONE;
  const check = (child) => {
    if (result !== PROVEN && child?._zod) {
      const answer = isRecursive(child, stack, resolve);
      if (answer > result)
        result = answer;
    }
  };
  const shape = (sh, spread) => {
    let answer = NONE;
    for (const key of Reflect.ownKeys(sh)) {
      const desc = Object.getOwnPropertyDescriptor(sh, key);
      if (spread && !desc.enumerable)
        continue;
      const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
      if (child > answer)
        answer = child;
    }
    return answer;
  };
  const merge = (answer) => {
    if (answer > result)
      result = answer;
  };
  const def = inst._zod.def;
  const kind = def.type;
  switch (kind) {
    case "object": {
      const raw = rawShape(def);
      merge(raw ? shape(raw, true) : ASSUMED);
      check(def.catchall);
      break;
    }
    case "array":
      check(def.element);
      break;
    case "tuple":
      for (const el of def.items)
        check(el);
      check(def.rest);
      break;
    case "record":
    case "map":
      check(def.keyType);
      check(def.valueType);
      break;
    case "set":
      check(def.valueType);
      break;
    case "union":
      for (const el of def.options)
        check(el);
      break;
    case "intersection":
      check(def.left);
      check(def.right);
      break;
    case "optional":
    case "nullable":
    case "default":
    case "prefault":
    case "catch":
    case "readonly":
    case "nonoptional":
    case "promise":
    case "success":
      check(def.innerType);
      break;
    case "pipe":
      check(def.in);
      check(def.out);
      break;
    case "function":
      check(def.input);
      check(def.output);
      break;
    case "lazy": {
      const inner = def._cachedInner ?? (resolve ? inst._zod.innerType : undefined);
      merge(inner ? isRecursive(inner, stack, false) : ASSUMED);
      break;
    }
    case "template_literal":
    case "string":
    case "number":
    case "int":
    case "boolean":
    case "bigint":
    case "symbol":
    case "undefined":
    case "null":
    case "void":
    case "never":
    case "any":
    case "unknown":
    case "date":
    case "nan":
    case "enum":
    case "literal":
    case "file":
    case "transform":
    case "custom":
      break;
    default: {
      for (const key in def) {
        const desc = Object.getOwnPropertyDescriptor(def, key);
        if (!desc || desc.get)
          continue;
        const value = desc.value;
        if (!value || typeof value !== "object")
          continue;
        if (value._zod)
          check(value);
        else if (Array.isArray(value))
          for (const el of value)
            check(el);
      }
    }
  }
  stack.delete(inst);
  return settle(inst, result);
}
function settle(inst, answer) {
  if (answer !== ASSUMED)
    recursive.set(inst, answer === PROVEN);
  return answer;
}
function bucketFor(state, inst) {
  let bucket = state.buckets.get(inst);
  if (!bucket) {
    bucket = new WeakMap;
    state.buckets.set(inst, bucket);
  }
  return bucket;
}
var handoff;
var open = [];
var memo = {
  alloc(_inst, payload, empty) {
    const bucket = handoff;
    if (!bucket)
      return empty;
    handoff = undefined;
    const entry = { value: empty, issues: null };
    bucket.set(payload.value, entry);
    open.push(entry);
    return empty;
  },
  guard(inst) {
    var _a;
    (_a = inst._zod).deferred ?? (_a.deferred = []);
    inst._zod.deferred.push(() => {
      const base = inst._zod.parse;
      const wrapped = (payload, ctx) => {
        if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value))
          throw new $ZodCyclicError;
        return base(payload, ctx);
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base)
        inst._zod.run = wrapped;
    });
  },
  attach(inst) {
    var _a;
    let isRecursiveInst;
    let rechecked = false;
    let lastCtx;
    let lastBucket;
    (_a = inst._zod).deferred ?? (_a.deferred = []);
    inst._zod.deferred.push(() => {
      const base = inst._zod.parse;
      const wrapped = (payload, ctx) => {
        if (isRecursiveInst === undefined) {
          const walked = isRecursive(inst, new Set, false);
          if (walked === NONE) {
            inst._zod.parse = base;
            if (inst._zod.run === wrapped)
              inst._zod.run = base;
            return base(payload, ctx);
          }
          if (walked === PROVEN || rechecked)
            isRecursiveInst = true;
          else
            rechecked = true;
        }
        const input = payload.value;
        if (!isRef(input))
          return base(payload, ctx);
        let state = ctx[STATE];
        if (!state) {
          state = { buckets: new WeakMap, backEdges: undefined };
          ctx[STATE] = state;
        }
        let bucket;
        if (lastCtx === ctx) {
          bucket = lastBucket;
        } else {
          bucket = bucketFor(state, inst);
          lastCtx = ctx;
          lastBucket = bucket;
        }
        const hit = bucket.get(input);
        if (hit) {
          payload.value = hit.value;
          if (hit.issues) {
            if (hit.issues.length)
              payload.issues.push(...cloneIssues(hit.issues));
          } else {
            payload.memo = true;
            state.backEdges ?? (state.backEdges = new WeakSet);
            state.backEdges.add(hit.value);
          }
          return payload;
        }
        handoff = bucket;
        const depth = open.length;
        const result = base(payload, ctx);
        handoff = undefined;
        const entry = open.length > depth ? open.pop() : undefined;
        if (result instanceof Promise) {
          return result.then((r) => {
            if (entry)
              entry.issues = r.issues.length ? cloneIssues(r.issues) : NO_ISSUES;
            return r;
          });
        }
        if (entry)
          entry.issues = result.issues.length ? cloneIssues(result.issues) : NO_ISSUES;
        return result;
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base)
        inst._zod.run = wrapped;
    });
  }
};
function memoizer() {
  return memo;
}
function isBackEdge(ctx, value) {
  const backEdges = ctx[STATE]?.backEdges;
  return backEdges !== undefined && isRef(value) && backEdges.has(value);
}
// node_modules/zod/v4/locales/en.js
var error = () => {
  const Sizable = {
    string: { unit: "characters", verb: "to have" },
    file: { unit: "bytes", verb: "to have" },
    array: { unit: "items", verb: "to have" },
    set: { unit: "items", verb: "to have" },
    map: { unit: "entries", verb: "to have" }
  };
  function getSizing(origin) {
    return Sizable[origin] ?? null;
  }
  const FormatDictionary = {
    regex: "input",
    email: "email address",
    url: "URL",
    emoji: "emoji",
    uuid: "UUID",
    uuidv4: "UUIDv4",
    uuidv6: "UUIDv6",
    nanoid: "nanoid",
    guid: "GUID",
    cuid: "cuid",
    cuid2: "cuid2",
    ulid: "ULID",
    xid: "XID",
    ksuid: "KSUID",
    datetime: "ISO datetime",
    date: "ISO date",
    time: "ISO time",
    duration: "ISO duration",
    ipv4: "IPv4 address",
    ipv6: "IPv6 address",
    mac: "MAC address",
    cidrv4: "IPv4 range",
    cidrv6: "IPv6 range",
    base64: "base64-encoded string",
    base64url: "base64url-encoded string",
    json_string: "JSON string",
    e164: "E.164 number",
    currency_code: "currency code",
    credit_card: "credit card number",
    iban: "IBAN",
    jwt: "JWT",
    template_literal: "input"
  };
  const TypeDictionary = {
    nan: "NaN"
  };
  function getTypeName(type, input) {
    if (type === "number" && typeof input === "number" && !Number.isFinite(input)) {
      return String(input);
    }
    return TypeDictionary[type] ?? type;
  }
  return (issue) => {
    switch (issue.code) {
      case "invalid_type": {
        const expected = getTypeName(issue.expected);
        const receivedType = parsedType(issue.input);
        const received = getTypeName(receivedType, issue.input);
        return `Invalid input: expected ${expected}, received ${received}`;
      }
      case "invalid_value":
        if (issue.values.length === 1)
          return `Invalid input: expected ${stringifyPrimitive(issue.values[0])}`;
        return `Invalid option: expected one of ${joinValues(issue.values, "|")}`;
      case "too_big": {
        const adj = issue.exact ? "exactly " : issue.inclusive ? "<=" : "<";
        const sizing = getSizing(issue.origin);
        if (sizing)
          return `Too big: expected ${issue.origin ?? "value"} to have ${adj}${issue.maximum.toString()} ${sizing.unit ?? "elements"}`;
        return `Too big: expected ${issue.origin ?? "value"} to be ${adj}${issue.maximum.toString()}`;
      }
      case "too_small": {
        const adj = issue.exact ? "exactly " : issue.inclusive ? ">=" : ">";
        const sizing = getSizing(issue.origin);
        if (sizing) {
          return `Too small: expected ${issue.origin} to have ${adj}${issue.minimum.toString()} ${sizing.unit}`;
        }
        return `Too small: expected ${issue.origin} to be ${adj}${issue.minimum.toString()}`;
      }
      case "invalid_format": {
        const _issue = issue;
        if (_issue.format === "starts_with") {
          return `Invalid string: must start with "${_issue.prefix}"`;
        }
        if (_issue.format === "ends_with")
          return `Invalid string: must end with "${_issue.suffix}"`;
        if (_issue.format === "includes")
          return `Invalid string: must include "${_issue.includes}"`;
        if (_issue.format === "regex")
          return `Invalid string: must match pattern ${_issue.pattern}`;
        return `Invalid ${FormatDictionary[_issue.format] ?? issue.format}`;
      }
      case "not_multiple_of":
        return `Invalid number: must be a multiple of ${issue.divisor}`;
      case "unrecognized_keys":
        return `Unrecognized key${issue.keys.length > 1 ? "s" : ""}: ${joinValues(issue.keys, ", ")}`;
      case "invalid_key":
        return `Invalid key in ${issue.origin}`;
      case "invalid_union":
        if (issue.options && Array.isArray(issue.options) && issue.options.length > 0) {
          const opts = issue.options.map((o) => `'${o}'`).join(" | ");
          return `Invalid discriminator value. Expected ${opts}`;
        }
        if (issue.inclusive === false) {
          return "Invalid input: more than one option matched";
        }
        return "Invalid input";
      case "invalid_element":
        return `Invalid value in ${issue.origin}`;
      default:
        return `Invalid input`;
    }
  };
};
function en_default() {
  return {
    localeError: error()
  };
}
// node_modules/zod/v4/core/registries.js
var _a2;
class $ZodRegistry {
  constructor() {
    this._map = new WeakMap;
    this._idmap = new Map;
  }
  add(schema, ..._meta) {
    const meta = _meta[0];
    this._map.set(schema, meta);
    if (meta && typeof meta === "object" && "id" in meta) {
      this._idmap.set(meta.id, schema);
    }
    return this;
  }
  clear() {
    this._map = new WeakMap;
    this._idmap = new Map;
    return this;
  }
  remove(schema) {
    const meta = this._map.get(schema);
    if (meta && typeof meta === "object" && "id" in meta) {
      this._idmap.delete(meta.id);
    }
    this._map.delete(schema);
    return this;
  }
  get(schema) {
    const p = schema._zod.parent;
    if (p) {
      const pm = { ...this.get(p) ?? {} };
      delete pm.id;
      const f = { ...pm, ...this._map.get(schema) };
      return Object.keys(f).length ? f : undefined;
    }
    return this._map.get(schema);
  }
  has(schema) {
    return this._map.has(schema);
  }
}
function registry() {
  return new $ZodRegistry;
}
(_a2 = globalThis).__zod_globalRegistry ?? (_a2.__zod_globalRegistry = registry());
var globalRegistry = globalThis.__zod_globalRegistry;
// node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
  if (def.checks)
    def.checks = [...def.checks];
  return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class, params) {
  return new Class(snapshotChecks({ type: "string", ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _coercedString(Class, params) {
  return new Class(snapshotChecks({ type: "string", coerce: true, ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _email(Class, params) {
  return new Class({
    type: "string",
    format: "email",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _guid(Class, params) {
  return new Class({
    type: "string",
    format: "guid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuid(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv4(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v4",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv6(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v6",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv7(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v7",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _url(Class, params) {
  return new Class({
    type: "string",
    format: "url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _emoji2(Class, params) {
  return new Class({
    type: "string",
    format: "emoji",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _nanoid(Class, params) {
  return new Class({
    type: "string",
    format: "nanoid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cuid(Class, params) {
  return new Class({
    type: "string",
    format: "cuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cuid2(Class, params) {
  return new Class({
    type: "string",
    format: "cuid2",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ulid(Class, params) {
  return new Class({
    type: "string",
    format: "ulid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _xid(Class, params) {
  return new Class({
    type: "string",
    format: "xid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ksuid(Class, params) {
  return new Class({
    type: "string",
    format: "ksuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ipv4(Class, params) {
  return new Class({
    type: "string",
    format: "ipv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ipv6(Class, params) {
  return new Class({
    type: "string",
    format: "ipv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cidrv4(Class, params) {
  return new Class({
    type: "string",
    format: "cidrv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cidrv6(Class, params) {
  return new Class({
    type: "string",
    format: "cidrv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _base64(Class, params) {
  return new Class({
    type: "string",
    format: "base64",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _base64url(Class, params) {
  return new Class({
    type: "string",
    format: "base64url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _e164(Class, params) {
  return new Class({
    type: "string",
    format: "e164",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _jwt(Class, params) {
  return new Class({
    type: "string",
    format: "jwt",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDateTime(Class, params) {
  return new Class({
    type: "string",
    format: "datetime",
    check: "string_format",
    offset: false,
    local: false,
    precision: null,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDate(Class, params) {
  return new Class({
    type: "string",
    format: "date",
    check: "string_format",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoTime(Class, params) {
  return new Class({
    type: "string",
    format: "time",
    check: "string_format",
    precision: null,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDuration(Class, params) {
  return new Class({
    type: "string",
    format: "duration",
    check: "string_format",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _number(Class, params) {
  return new Class(snapshotChecks({ type: "number", checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _coercedNumber(Class, params) {
  return new Class(snapshotChecks({ type: "number", coerce: true, checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _int(Class, params) {
  return new Class({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class, params) {
  return new Class({
    type: "boolean",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedBoolean(Class, params) {
  return new Class({
    type: "boolean",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedBigint(Class, params) {
  return new Class({
    type: "bigint",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class) {
  return new Class({
    type: "unknown"
  });
}
// @__NO_SIDE_EFFECTS__
function _never(Class, params) {
  return new Class({
    type: "never",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedDate(Class, params) {
  return new Class({
    type: "date",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _multipleOf(value, params) {
  return new $ZodCheckMultipleOf({
    check: "multiple_of",
    ...normalizeParams(params),
    value
  });
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _length(length, params) {
  return new $ZodCheckLengthEquals({
    check: "length_equals",
    ...normalizeParams(params),
    length
  });
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}
// @__NO_SIDE_EFFECTS__
function _lowercase(params) {
  return new $ZodCheckLowerCase({
    check: "string_format",
    format: "lowercase",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uppercase(params) {
  return new $ZodCheckUpperCase({
    check: "string_format",
    format: "uppercase",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _includes(includes, params) {
  return new $ZodCheckIncludes({
    check: "string_format",
    format: "includes",
    ...normalizeParams(params),
    includes
  });
}
// @__NO_SIDE_EFFECTS__
function _startsWith(prefix, params) {
  return new $ZodCheckStartsWith({
    check: "string_format",
    format: "starts_with",
    ...normalizeParams(params),
    prefix
  });
}
// @__NO_SIDE_EFFECTS__
function _endsWith(suffix, params) {
  return new $ZodCheckEndsWith({
    check: "string_format",
    format: "ends_with",
    ...normalizeParams(params),
    suffix
  });
}
// @__NO_SIDE_EFFECTS__
function _overwrite(tx) {
  return new $ZodCheckOverwrite({
    check: "overwrite",
    tx
  });
}
// @__NO_SIDE_EFFECTS__
function _normalize(form) {
  return _overwrite((input) => input.normalize(form));
}
// @__NO_SIDE_EFFECTS__
function _trim() {
  return _overwrite((input) => input.trim());
}
// @__NO_SIDE_EFFECTS__
function _toLowerCase() {
  return _overwrite((input) => input.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function _toUpperCase() {
  return _overwrite((input) => input.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function _slugify() {
  return _overwrite((input) => slugify(input));
}
// @__NO_SIDE_EFFECTS__
function _array(Class, element, params) {
  return new Class({
    type: "array",
    element,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _refine(Class, fn, _params) {
  const schema = new Class({
    type: "custom",
    check: "custom",
    fn,
    ...normalizeParams(_params)
  });
  return schema;
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
  const ch = _check((payload) => {
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, ch._zod.def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = ch);
        _issue.continue ?? (_issue.continue = !ch._zod.def.abort);
        payload.issues.push(issue(_issue));
      }
    };
    return fn(payload.value, payload);
  }, params);
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
  const ch = new $ZodCheck({
    check: "custom",
    ...normalizeParams(params)
  });
  ch._zod.check = fn;
  return ch;
}
// node_modules/zod/v4/core/to-json-schema.js
function assignProps(target, ...sources) {
  for (const source of sources) {
    for (const key of Reflect.ownKeys(source)) {
      if (Object.prototype.propertyIsEnumerable.call(source, key)) {
        assignProp(target, key, source[key]);
      }
    }
  }
  return target;
}
function initializeContext(params) {
  let target = params?.target ?? "draft-2020-12";
  if (target === "draft-4")
    target = "draft-04";
  if (target === "draft-7")
    target = "draft-07";
  return {
    processors: params.processors ?? {},
    metadataRegistry: params?.metadata ?? globalRegistry,
    target,
    unrepresentable: params?.unrepresentable ?? "throw",
    override: params?.override ?? (() => {}),
    io: params?.io ?? "output",
    counter: 0,
    seen: new Map,
    sharedDefsExtractedFor: undefined,
    sharedEmitDoneFor: undefined,
    cycles: params?.cycles ?? "ref",
    reused: params?.reused ?? "inline",
    intersections: [],
    deferred: [],
    external: params?.external ?? undefined
  };
}
function handleUnrepresentable(schema, ctx, json, params, message) {
  const result = typeof ctx.unrepresentable === "function" ? ctx.unrepresentable({ zodSchema: schema, path: params.path, message }) : ctx.unrepresentable;
  if (result === "any")
    return false;
  if (result === undefined || result === "throw")
    throw new Error(message);
  Object.assign(json, result);
  return true;
}
function processSchema(schema, ctx, _params = { path: [], schemaPath: [] }) {
  var _a;
  const def = schema._zod.def;
  const seen = ctx.seen.get(schema);
  if (seen) {
    seen.count++;
    const isCycle = _params.schemaPath.includes(schema);
    if (isCycle) {
      seen.cycle = _params.path;
    }
    return seen.schema;
  }
  const result = { schema: {}, count: 1, cycle: undefined, path: _params.path };
  ctx.seen.set(schema, result);
  ctx.sharedDefsExtractedFor = undefined;
  ctx.sharedEmitDoneFor = undefined;
  const overrideSchema = schema._zod.toJSONSchema?.();
  if (overrideSchema) {
    result.schema = overrideSchema;
  } else {
    const params = {
      ..._params,
      schemaPath: [..._params.schemaPath, schema],
      path: _params.path
    };
    if (schema._zod.processJSONSchema) {
      schema._zod.processJSONSchema(ctx, result.schema, params);
    } else {
      const _json = result.schema;
      const processor = ctx.processors[def.type];
      if (!processor) {
        throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
      }
      processor(schema, ctx, _json, params);
    }
    const parent = schema._zod.parent;
    if (parent) {
      if (!result.ref)
        result.ref = parent;
      processSchema(parent, ctx, params);
      ctx.seen.get(parent).isParent = true;
    }
  }
  const meta = ctx.metadataRegistry.get(schema);
  if (meta)
    assignProps(result.schema, meta);
  if (ctx.io === "input" && isTransforming(schema)) {
    delete result.schema.examples;
    delete result.schema.default;
  }
  if (ctx.io === "input" && "_prefault" in result.schema)
    (_a = result.schema).default ?? (_a.default = result.schema._prefault);
  delete result.schema._prefault;
  const _result = ctx.seen.get(schema);
  return _result.schema;
}
function encodeJSONPointerSegment(segment) {
  return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}
function extractDefs(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  if (ctx.external && ctx.sharedDefsExtractedFor === ctx.external)
    return;
  const idToSchema = new Map;
  for (const entry of ctx.seen.entries()) {
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      const existing = idToSchema.get(id);
      if (existing && existing !== entry[0]) {
        throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
      }
      idToSchema.set(id, entry[0]);
    }
  }
  const makeURI = (entry) => {
    const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
    if (ctx.external) {
      const externalId = ctx.external.registry.get(entry[0])?.id;
      const uriGenerator = ctx.external.uri ?? ((id) => id);
      if (externalId) {
        return { ref: uriGenerator(externalId) };
      }
      const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
      entry[1].defId = id;
      return { defId: id, ref: `${uriGenerator("__shared")}#/${defsSegment}/${encodeJSONPointerSegment(id)}` };
    }
    const uriPrefix = `#`;
    const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
    if (entry[1] === root && !entry[1].schema.id) {
      return { ref: uriPrefix };
    }
    const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
    return { defId, ref: defUriPrefix + encodeJSONPointerSegment(defId) };
  };
  const extractToDef = (entry) => {
    if (entry[1].schema.$ref) {
      return;
    }
    const seen = entry[1];
    const { ref, defId } = makeURI(entry);
    seen.def = { ...seen.schema };
    if (defId)
      seen.defId = defId;
    const schema = seen.schema;
    for (const key in schema) {
      delete schema[key];
    }
    schema.$ref = ref;
  };
  if (ctx.cycles === "throw") {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.cycle) {
        throw new Error("Cycle detected: " + `#/${seen.cycle?.join("/")}/<root>` + '\n\nSet the `cycles` parameter to `"ref"` to resolve cyclical schemas with defs.');
      }
    }
  }
  for (const entry of ctx.seen.entries()) {
    const seen = entry[1];
    if (schema === entry[0]) {
      extractToDef(entry);
      continue;
    }
    if (ctx.external) {
      const ext = ctx.external.registry.get(entry[0])?.id;
      if (schema !== entry[0] && ext) {
        extractToDef(entry);
        continue;
      }
    }
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      extractToDef(entry);
      continue;
    }
    if (seen.cycle) {
      extractToDef(entry);
      continue;
    }
    if (seen.count > 1) {
      if (ctx.reused === "ref") {
        extractToDef(entry);
      }
    }
  }
  if (ctx.external)
    ctx.sharedDefsExtractedFor = ctx.external;
}
function compactTypeUnion(schema) {
  const options = schema.anyOf;
  if (!Array.isArray(options) || options.length === 0 || schema.type !== undefined)
    return;
  const types = [];
  for (const option of options) {
    if (!option || typeof option !== "object")
      return;
    compactTypeUnion(option);
    const keys = Object.keys(option);
    if (keys.length !== 1 || keys[0] !== "type")
      return;
    const type = option.type;
    for (const member of Array.isArray(type) ? type : [type]) {
      if (typeof member !== "string")
        return;
      if (!types.includes(member))
        types.push(member);
    }
  }
  delete schema.anyOf;
  schema.type = types.length === 1 ? types[0] : types;
}
var FOLDABLE_KEYS = new Set(["type", "properties", "required", "additionalProperties"]);
var UNION_KEYS = ["oneOf", "anyOf"];
function undeclaredConstraint(member) {
  const extra = member.additionalProperties;
  if (extra === undefined || extra === false || typeof extra !== "object" || extra === null)
    return null;
  return Object.keys(extra).length ? extra : null;
}
function foldObjects(members) {
  const objects = [];
  for (const member of members) {
    if (typeof member !== "object" || member.type !== "object")
      return null;
    for (const key in member) {
      if (!FOLDABLE_KEYS.has(key))
        return null;
    }
    objects.push(member);
  }
  const properties = {};
  const required = new Set;
  for (const object of objects) {
    for (const key in object.properties) {
      if (Object.prototype.hasOwnProperty.call(properties, key))
        continue;
      const parts = [];
      for (const other of objects) {
        const part = other.properties?.[key] ?? undeclaredConstraint(other);
        if (part === null || part === undefined)
          continue;
        if (!parts.some((seen) => JSON.stringify(seen) === JSON.stringify(part)))
          parts.push(part);
      }
      const merged = parts.length === 1 ? parts[0] : foldObjects(parts) ?? { allOf: parts };
      assignProp(properties, key, merged);
    }
    for (const key of object.required ?? [])
      required.add(key);
  }
  const folded = { type: "object", properties };
  if (required.size)
    folded.required = [...required];
  if (objects.every((object) => object.additionalProperties === false)) {
    folded.additionalProperties = false;
  } else {
    const constraints = [];
    for (const object of objects) {
      const constraint = undeclaredConstraint(object);
      if (constraint && !constraints.some((seen) => JSON.stringify(seen) === JSON.stringify(constraint)))
        constraints.push(constraint);
    }
    if (constraints.length === 1)
      folded.additionalProperties = constraints[0];
    else if (constraints.length > 1)
      folded.additionalProperties = { allOf: constraints };
  }
  return folded;
}
function foldIntersection(json) {
  const allOf = json.allOf;
  if (!Array.isArray(allOf) || allOf.length < 2)
    return;
  for (const key of FOLDABLE_KEYS)
    if (key in json)
      return;
  const unions = allOf.filter((m) => UNION_KEYS.some((k) => Array.isArray(m[k])));
  let folded = null;
  if (!unions.length) {
    folded = foldObjects(allOf);
  } else {
    const union = unions[0];
    const keyword = UNION_KEYS.find((k) => Array.isArray(union[k]));
    if (Object.keys(union).length !== 1)
      return;
    const rest = allOf.filter((m) => m !== union);
    const branches = union[keyword].map((branch) => foldObjects([...rest, branch]));
    if (branches.some((b) => !b))
      return;
    folded = { [keyword]: branches };
  }
  if (!folded)
    return;
  delete json.allOf;
  assignProps(json, folded);
}
function finalize(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  const flattenRef = (zodSchema) => {
    const seen = ctx.seen.get(zodSchema);
    if (seen.ref === null)
      return;
    const schema = seen.def ?? seen.schema;
    const _cached = { ...schema };
    const ref = seen.ref;
    seen.ref = null;
    if (ref) {
      flattenRef(ref);
      const refSeen = ctx.seen.get(ref);
      const refSchema = refSeen.schema;
      if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
        schema.allOf = schema.allOf ?? [];
        schema.allOf.push(refSchema);
      } else {
        assignProps(schema, refSchema);
      }
      assignProps(schema, _cached);
      const isParentRef = zodSchema._zod.parent === ref;
      if (isParentRef) {
        for (const key in schema) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (!(key in _cached)) {
            delete schema[key];
          }
        }
      }
      if (refSchema.$ref && refSeen.def) {
        for (const key in schema) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (key in refSeen.def && JSON.stringify(schema[key]) === JSON.stringify(refSeen.def[key])) {
            delete schema[key];
          }
        }
      }
    }
    const parent = zodSchema._zod.parent;
    if (parent && parent !== ref) {
      flattenRef(parent);
      const parentSeen = ctx.seen.get(parent);
      if (parentSeen?.schema.$ref) {
        schema.$ref = parentSeen.schema.$ref;
        if (parentSeen.def) {
          for (const key in schema) {
            if (key === "$ref" || key === "allOf")
              continue;
            if (key in parentSeen.def && JSON.stringify(schema[key]) === JSON.stringify(parentSeen.def[key])) {
              delete schema[key];
            }
          }
        }
      }
    }
    ctx.override({
      zodSchema,
      jsonSchema: schema,
      path: seen.path ?? []
    });
  };
  if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
    for (const entry of [...ctx.seen.entries()].reverse()) {
      flattenRef(entry[0]);
    }
    if (ctx.target !== "openapi-3.0") {
      for (const entry of ctx.seen.entries()) {
        compactTypeUnion(entry[1].def ?? entry[1].schema);
      }
    }
    for (const rewrite of ctx.deferred)
      rewrite();
    if (ctx.intersections.length) {
      const carriers = new Map;
      for (const seen of ctx.seen.values()) {
        for (const json of [seen.schema, seen.def]) {
          const allOf = json?.allOf;
          if (!Array.isArray(allOf))
            continue;
          const existing = carriers.get(allOf);
          if (existing)
            existing.push(json);
          else
            carriers.set(allOf, [json]);
        }
      }
      for (const allOf of ctx.intersections) {
        for (const json of carriers.get(allOf) ?? [])
          foldIntersection(json);
      }
    }
  }
  const result = {};
  if (ctx.target === "draft-2020-12") {
    result.$schema = "https://json-schema.org/draft/2020-12/schema";
  } else if (ctx.target === "draft-07") {
    result.$schema = "http://json-schema.org/draft-07/schema#";
  } else if (ctx.target === "draft-04") {
    result.$schema = "http://json-schema.org/draft-04/schema#";
  } else if (ctx.target === "openapi-3.0") {}
  if (ctx.external?.uri) {
    const id = ctx.external.registry.get(schema)?.id;
    if (!id)
      throw new Error("Schema is missing an `id` property");
    result.$id = ctx.external.uri(id);
  }
  assignProps(result, root.defId ? root.schema : root.def ?? root.schema);
  const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
  if (rootMetaId !== undefined && result.id === rootMetaId)
    delete result.id;
  const defs = ctx.external?.defs ?? {};
  if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.def && seen.defId) {
        if (seen.def.id === seen.defId)
          delete seen.def.id;
        assignProp(defs, seen.defId, seen.def);
      }
    }
  }
  if (ctx.external)
    ctx.sharedEmitDoneFor = ctx.external;
  if (ctx.external) {} else {
    if (Object.keys(defs).length > 0) {
      if (ctx.target === "draft-2020-12") {
        result.$defs = defs;
      } else {
        result.definitions = defs;
      }
    }
  }
  try {
    const finalized = JSON.parse(JSON.stringify(result));
    Object.defineProperty(finalized, "~standard", {
      value: {
        ...schema["~standard"],
        jsonSchema: {
          input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
          output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
        }
      },
      enumerable: false,
      writable: false
    });
    return finalized;
  } catch (_err) {
    throw new Error("Error converting schema to JSON.");
  }
}
function isTransforming(_schema, _ctx) {
  const ctx = _ctx ?? { seen: new Set };
  if (ctx.seen.has(_schema))
    return false;
  ctx.seen.add(_schema);
  const def = _schema._zod.def;
  if (def.type === "transform")
    return true;
  if (def.type === "array")
    return isTransforming(def.element, ctx);
  if (def.type === "set")
    return isTransforming(def.valueType, ctx);
  if (def.type === "lazy")
    return isTransforming(def.getter(), ctx);
  if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault" || def.type === "catch") {
    return isTransforming(def.innerType, ctx);
  }
  if (def.type === "intersection") {
    return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
  }
  if (def.type === "record" || def.type === "map") {
    return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
  }
  if (def.type === "pipe") {
    if (_schema._zod.traits.has("$ZodCodec"))
      return true;
    return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
  }
  if (def.type === "object") {
    for (const key in def.shape) {
      if (isTransforming(def.shape[key], ctx))
        return true;
    }
    return false;
  }
  if (def.type === "union") {
    for (const option of def.options) {
      if (isTransforming(option, ctx))
        return true;
    }
    return false;
  }
  if (def.type === "tuple") {
    for (const item of def.items) {
      if (isTransforming(item, ctx))
        return true;
    }
    if (def.rest && isTransforming(def.rest, ctx))
      return true;
    return false;
  }
  return false;
}
var createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
  const ctx = initializeContext({ ...params, processors });
  processSchema(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};
var createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
  const { libraryOptions, target } = params ?? {};
  const ctx = initializeContext({ ...libraryOptions ?? {}, target, io, processors });
  processSchema(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};
// node_modules/zod/v4/core/json-schema-processors.js
var narrowMin = (agg, key, value) => {
  if (agg[key] === undefined || value > agg[key])
    agg[key] = value;
};
var narrowMax = (agg, key, value) => {
  if (agg[key] === undefined || value < agg[key])
    agg[key] = value;
};
var narrowBoth = (agg, value) => {
  narrowMin(agg, "minimum", value);
  narrowMax(agg, "maximum", value);
};
var addDivisor = (agg, value) => {
  agg.multipleOf ?? (agg.multipleOf = []);
  if (!agg.multipleOf.includes(value))
    agg.multipleOf.push(value);
};
var addPattern = (agg, pattern) => {
  agg.patterns ?? (agg.patterns = new Set);
  agg.patterns.add(pattern);
};
var intersectMime = (agg, mime) => {
  agg.mime = agg.mime ? agg.mime.filter((m) => mime.includes(m)) : [...mime];
};
var setFormat = (agg, format) => {
  agg.format = format;
  if (format.includes("int"))
    agg.isInt = true;
};
var minContributor = (agg, def) => narrowMin(agg, "minimum", def.minimum);
var maxContributor = (agg, def) => narrowMax(agg, "maximum", def.maximum);
var formatContributor = (ranges) => (agg, def) => {
  setFormat(agg, def.format);
  const [minimum, maximum] = ranges[def.format];
  narrowMin(agg, "minimum", minimum);
  narrowMax(agg, "maximum", maximum);
};
var contributors = {
  greater_than: (agg, def) => narrowMin(agg, def.inclusive ? "minimum" : "exclusiveMinimum", def.value),
  less_than: (agg, def) => narrowMax(agg, def.inclusive ? "maximum" : "exclusiveMaximum", def.value),
  multiple_of: (agg, def) => addDivisor(agg, def.value),
  number_format: formatContributor(NUMBER_FORMAT_RANGES),
  bigint_format: formatContributor(BIGINT_FORMAT_RANGES),
  min_length: minContributor,
  max_length: maxContributor,
  length_equals: (agg, def) => narrowBoth(agg, def.length),
  min_size: minContributor,
  max_size: maxContributor,
  size_equals: (agg, def) => narrowBoth(agg, def.size),
  string_format: (agg, def) => {
    setFormat(agg, def.format);
    if (def.pattern)
      addPattern(agg, def.pattern);
    if (def.format === "base64" || def.format === "base64url")
      agg.contentEncoding = def.format;
    if (def.local || def.precision === -1)
      agg.laxFormat = true;
  },
  mime_type: (agg, def) => intersectMime(agg, def.mime)
};
function aggregateChecks(schema) {
  const agg = {};
  const def = schema._zod.def;
  const list = schema._zod.traits.has("$ZodCheck") ? [schema, ...def.checks ?? []] : def.checks ?? [];
  for (const ch of list)
    contributors[ch._zod.def.check]?.(agg, ch._zod.def);
  const bag = schema._zod.bag;
  if (bag.minimum !== undefined)
    narrowMin(agg, "minimum", bag.minimum);
  if (bag.exclusiveMinimum !== undefined)
    narrowMin(agg, "exclusiveMinimum", bag.exclusiveMinimum);
  if (bag.maximum !== undefined)
    narrowMax(agg, "maximum", bag.maximum);
  if (bag.exclusiveMaximum !== undefined)
    narrowMax(agg, "exclusiveMaximum", bag.exclusiveMaximum);
  if (bag.multipleOf !== undefined)
    addDivisor(agg, bag.multipleOf);
  if (bag.format !== undefined) {
    agg.format ?? (agg.format = bag.format);
    if (bag.format.includes("int"))
      agg.isInt = true;
  }
  if (bag.mime)
    intersectMime(agg, bag.mime);
  for (const pattern of bag.patterns ?? [])
    addPattern(agg, pattern);
  return agg;
}
var formatMap = {
  guid: "uuid",
  url: "uri",
  datetime: "date-time",
  json_string: "json-string",
  regex: ""
};
var exactPatterns = new Map([
  [base64Charset, base64],
  [base64urlCharset, base64url]
]);
var exactPattern = (p) => exactPatterns.get(p) ?? p;
var stringProcessor = (schema, ctx, _json, _params) => {
  const json = _json;
  json.type = "string";
  const { minimum, maximum, format, patterns, contentEncoding, laxFormat } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json.minLength = minimum;
  if (typeof maximum === "number")
    json.maxLength = maximum;
  if (format) {
    json.format = formatMap[format] ?? format;
    if (json.format === "")
      delete json.format;
    if (format === "time" || laxFormat) {
      delete json.format;
    }
  }
  if (contentEncoding)
    json.contentEncoding = contentEncoding;
  if (patterns && patterns.size > 0) {
    const patternList = [...patterns].map(exactPattern);
    if (patternList.length === 1)
      json.pattern = patternList[0].source;
    else if (patternList.length > 1) {
      json.allOf = [
        ...patternList.map((regex) => ({
          ...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
          pattern: regex.source
        }))
      ];
    }
  }
};
var numberProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const { minimum, maximum, multipleOf, exclusiveMaximum, exclusiveMinimum, isInt } = aggregateChecks(schema);
  json.type = isInt ? "integer" : "number";
  const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
  const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
  const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
  if (exMin) {
    if (legacy) {
      json.minimum = exclusiveMinimum;
      json.exclusiveMinimum = true;
    } else {
      json.exclusiveMinimum = exclusiveMinimum;
    }
  } else if (typeof minimum === "number") {
    json.minimum = minimum;
  }
  if (exMax) {
    if (legacy) {
      json.maximum = exclusiveMaximum;
      json.exclusiveMaximum = true;
    } else {
      json.exclusiveMaximum = exclusiveMaximum;
    }
  } else if (typeof maximum === "number") {
    json.maximum = maximum;
  }
  if (multipleOf) {
    const divisors = new Set;
    for (const divisor of multipleOf) {
      if (Number.isFinite(divisor) && divisor !== 0)
        divisors.add(Math.abs(divisor));
      else
        handleUnrepresentable(schema, ctx, json, params, `A multipleOf divisor of ${divisor} cannot be represented in JSON Schema`);
    }
    const [first, ...rest] = divisors;
    if (first !== undefined)
      json.multipleOf = first;
    if (rest.length)
      json.allOf = [...json.allOf ?? [], ...rest.map((m) => ({ multipleOf: m }))];
  }
};
var booleanProcessor = (_schema, _ctx, json, _params) => {
  json.type = "boolean";
};
var bigintProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "BigInt cannot be represented in JSON Schema");
};
var neverProcessor = (_schema, _ctx, json, _params) => {
  json.not = {};
};
var unknownProcessor = (_schema, _ctx, _json, _params) => {};
var dateProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "Date cannot be represented in JSON Schema");
};
var enumProcessor = (schema, _ctx, json, _params) => {
  const def = schema._zod.def;
  const values = getEnumValues(def.entries);
  if (values.length === 0) {
    json.not = {};
    return;
  }
  if (values.every((v) => typeof v === "number"))
    json.type = "number";
  if (values.every((v) => typeof v === "string"))
    json.type = "string";
  json.enum = values;
};
var literalProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  if (def.values.length === 0) {
    json.not = {};
    return;
  }
  const vals = [];
  for (const val of def.values) {
    if (val === undefined) {
      if (handleUnrepresentable(schema, ctx, json, params, "Literal `undefined` cannot be represented in JSON Schema"))
        return;
    } else if (typeof val === "bigint") {
      if (handleUnrepresentable(schema, ctx, json, params, "BigInt literals cannot be represented in JSON Schema"))
        return;
      vals.push(Number(val));
    } else {
      vals.push(val);
    }
  }
  if (vals.length === 0) {} else if (vals.length === 1) {
    const val = vals[0];
    json.type = val === null ? "null" : typeof val;
    if (ctx.target === "draft-04" || ctx.target === "openapi-3.0") {
      json.enum = [val];
    } else {
      json.const = val;
    }
  } else {
    if (vals.every((v) => typeof v === "number"))
      json.type = "number";
    if (vals.every((v) => typeof v === "string"))
      json.type = "string";
    if (vals.every((v) => typeof v === "boolean"))
      json.type = "boolean";
    if (vals.every((v) => v === null))
      json.type = "null";
    json.enum = vals;
  }
};
var customProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "Custom types cannot be represented in JSON Schema");
};
var transformProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "Transforms cannot be represented in JSON Schema");
};
var arrayProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  const { minimum, maximum } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json.minItems = minimum;
  if (typeof maximum === "number")
    json.maxItems = maximum;
  json.type = "array";
  json.items = processSchema(def.element, ctx, {
    ...params,
    path: [...params.path, "items"]
  });
};
function inputOptin(schema) {
  const def = schema._zod.def;
  if (def.type === "pipe" && def.in._zod.traits.has("$ZodTransform")) {
    return inputOptin(def.out);
  }
  if (def.type === "catch") {
    return inputOptin(def.innerType);
  }
  return schema._zod.optin;
}
var objectProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  const shape = def.shape;
  const symbolKeys = Object.getOwnPropertySymbols(shape);
  if (symbolKeys.length && handleUnrepresentable(schema, ctx, json, params, "Symbol keys cannot be represented in JSON Schema")) {
    return;
  }
  json.type = "object";
  json.properties = {};
  for (const key in shape) {
    assignProp(json.properties, key, processSchema(shape[key], ctx, {
      ...params,
      path: [...params.path, "properties", key]
    }));
  }
  const requiredKeys = [];
  for (const key of Object.keys(shape)) {
    const field = def.shape[key];
    if (ctx.io === "input" ? inputOptin(field) === undefined : field._zod.optout === undefined) {
      requiredKeys.push(key);
    }
  }
  if (requiredKeys.length > 0) {
    json.required = requiredKeys;
  }
  if (def.catchall?._zod.def.type === "never") {
    json.additionalProperties = false;
  } else if (!def.catchall) {
    if (ctx.io === "output")
      json.additionalProperties = false;
  } else if (def.catchall) {
    json.additionalProperties = processSchema(def.catchall, ctx, {
      ...params,
      path: [...params.path, "additionalProperties"]
    });
  }
};
var unionProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const isExclusive = def.inclusive === false;
  const options = def.options.map((x, i) => processSchema(x, ctx, {
    ...params,
    path: [...params.path, isExclusive ? "oneOf" : "anyOf", i]
  }));
  if (isExclusive) {
    json.oneOf = options;
  } else {
    json.anyOf = options;
  }
};
var intersectionProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const a = processSchema(def.left, ctx, {
    ...params,
    path: [...params.path, "allOf", 0]
  });
  const b = processSchema(def.right, ctx, {
    ...params,
    path: [...params.path, "allOf", 1]
  });
  const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
  const allOf = [
    ...isSimpleIntersection(a) ? a.allOf : [a],
    ...isSimpleIntersection(b) ? b.allOf : [b]
  ];
  json.allOf = allOf;
  ctx.intersections.push(allOf);
};
var pendingRecords = new WeakMap;
var nullableProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const inner = processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  if (ctx.target === "openapi-3.0") {
    seen.ref = def.innerType;
    json.nullable = true;
  } else {
    json.anyOf = [inner, { type: "null" }];
  }
};
var nonoptionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
var UNREPRESENTABLE_DEFAULT = /* @__PURE__ */ Symbol();
function serializeDefaultValue(value, schema, ctx, json, params) {
  let unrepresentable = false;
  const serialized = JSON.stringify(value, (_, val) => {
    if (typeof val !== "bigint")
      return val;
    unrepresentable = true;
    return null;
  });
  if (!unrepresentable)
    return JSON.parse(serialized);
  handleUnrepresentable(schema, ctx, json, params, "BigInt defaults cannot be represented in JSON Schema");
  return UNREPRESENTABLE_DEFAULT;
}
var defaultProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
  if (value !== UNREPRESENTABLE_DEFAULT)
    json.default = value;
};
var prefaultProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  if (ctx.io !== "input")
    return;
  const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
  if (value !== UNREPRESENTABLE_DEFAULT)
    json._prefault = value;
};
var catchProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  let catchValue;
  try {
    catchValue = def.catchValue(undefined);
  } catch {
    handleUnrepresentable(schema, ctx, json, params, "Dynamic catch values are not supported in JSON Schema");
    return;
  }
  json.default = catchValue;
};
var pipeProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  const inIsTransform = def.in._zod.traits.has("$ZodTransform");
  const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
  processSchema(innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = innerType;
};
var readonlyProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  json.readOnly = true;
};
var optionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
// node_modules/zod/v4/classic/errors.js
var _installedErrorProtos = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function _lazyMethod(proto, key, make) {
  Object.defineProperty(proto, key, {
    configurable: true,
    enumerable: false,
    get() {
      const value = make(this);
      Object.defineProperty(this, key, { value, configurable: true, writable: true });
      return value;
    },
    set(value) {
      Object.defineProperty(this, key, { value, configurable: true, writable: true });
    }
  });
}
var initializer2 = (inst, issues) => {
  $ZodError.init(inst, issues);
  inst.name = "ZodError";
  const proto = Object.getPrototypeOf(inst);
  if (_installedErrorProtos.has(proto))
    return;
  _installedErrorProtos.add(proto);
  _lazyMethod(proto, "format", (self2) => (mapper) => formatError(self2, mapper));
  _lazyMethod(proto, "flatten", (self2) => (mapper) => flattenError(self2, mapper));
  _lazyMethod(proto, "addIssue", (self2) => (issue) => {
    self2.issues.push(issue);
    self2.message = JSON.stringify(self2.issues, jsonStringifyReplacer, 2);
  });
  _lazyMethod(proto, "addIssues", (self2) => (issues) => {
    self2.issues.push(...issues);
    self2.message = JSON.stringify(self2.issues, jsonStringifyReplacer, 2);
  });
  Object.defineProperty(proto, "isEmpty", {
    configurable: true,
    enumerable: false,
    get() {
      return this.issues.length === 0;
    }
  });
};
var ZodError = /* @__PURE__ */ $constructor("ZodError", initializer2);
var ZodRealError = /* @__PURE__ */ $constructor("ZodError", initializer2, undefined, {
  Parent: Error
});

// node_modules/zod/v4/classic/parse.js
var parse2 = /* @__PURE__ */ _parse(ZodRealError);
var parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
var safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
var safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
var encode = /* @__PURE__ */ _encode(ZodRealError);
var decode = /* @__PURE__ */ _decode(ZodRealError);
var encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
var decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
var safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
var safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
var safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
var safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);

// node_modules/zod/v4/classic/schemas.js
function _ensureDefaultLocale() {
  if (!globalConfig.localeError)
    config(en_default());
}
function _ensureDefaultMemoizer() {
  if (!globalConfig.memoizer)
    config({ memoizer: memoizer() });
}
var ZodType = /* @__PURE__ */ $constructor("ZodType", (inst, def) => {
  _ensureDefaultLocale();
  $ZodType.init(inst, def);
  inst.def = def;
  inst.type = def.type;
  return inst;
}, {
  check(...chks) {
    const def = this.def;
    return this.clone(mergeDefs(def, {
      checks: [
        ...def.checks ?? [],
        ...chks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
      ]
    }), { parent: true });
  },
  with(...chks) {
    return this.check(...chks);
  },
  clone(def, params) {
    return clone(this, def, params);
  },
  brand() {
    return this;
  },
  register(reg, meta) {
    reg.add(this, meta);
    return this;
  },
  refine(check, params) {
    return this.check(refine(check, params));
  },
  superRefine(refinement, params) {
    return this.check(superRefine(refinement, params));
  },
  overwrite(fn) {
    return this.check(_overwrite(fn));
  },
  optional() {
    return optional(this);
  },
  exactOptional() {
    return exactOptional(this);
  },
  nullable() {
    return nullable(this);
  },
  nullish() {
    return optional(nullable(this));
  },
  nonoptional(params) {
    return nonoptional(this, params);
  },
  array() {
    return array(this);
  },
  or(arg) {
    return union([this, arg]);
  },
  and(arg) {
    return intersection(this, arg);
  },
  transform(tx) {
    return pipe(this, transform(tx));
  },
  default(d) {
    return _default(this, d);
  },
  prefault(d) {
    return prefault(this, d);
  },
  catch(params) {
    return _catch(this, params);
  },
  pipe(target) {
    return pipe(this, target);
  },
  readonly() {
    return readonly(this);
  },
  describe(description) {
    const cl = this.clone();
    globalRegistry.add(cl, { description });
    return cl;
  },
  meta(...args) {
    if (args.length === 0)
      return globalRegistry.get(this);
    const cl = this.clone();
    globalRegistry.add(cl, args[0]);
    return cl;
  },
  isOptional() {
    return this.safeParse(undefined).success;
  },
  isNullable() {
    return this.safeParse(null).success;
  },
  apply(fn, ...args) {
    return args.length === 0 ? fn(this) : fn(this, ...args);
  },
  get "~standard"() {
    return hide(this, "~standard", {
      ...standardProps(this),
      jsonSchema: {
        input: createStandardJSONSchemaMethod(this, "input"),
        output: createStandardJSONSchemaMethod(this, "output")
      }
    });
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  },
  parse: function _parse(data, params) {
    return parse2(this, data, params, { callee: _parse });
  },
  parseAsync: async function _parseAsync(data, params) {
    return await parseAsync(this, data, params, { callee: _parseAsync });
  },
  safeParse(data, params) {
    return safeParse(this, data, params);
  },
  async safeParseAsync(data, params) {
    return safeParseAsync(this, data, params);
  },
  get spa() {
    return this?.safeParseAsync;
  },
  set spa(value) {
    own(this, "spa", value);
  },
  validate(data, params) {
    return validate(this, data, params);
  },
  validateAsync(data, params) {
    return validateAsync(this, data, params);
  },
  encode: function _encode(data, params) {
    return encode(this, data, params, { callee: _encode });
  },
  decode: function _decode(data, params) {
    return decode(this, data, params, { callee: _decode });
  },
  encodeAsync: async function _encodeAsync(data, params) {
    return await encodeAsync(this, data, params, { callee: _encodeAsync });
  },
  decodeAsync: async function _decodeAsync(data, params) {
    return await decodeAsync(this, data, params, { callee: _decodeAsync });
  },
  safeEncode(data, params) {
    return safeEncode(this, data, params);
  },
  safeDecode(data, params) {
    return safeDecode(this, data, params);
  },
  async safeEncodeAsync(data, params) {
    return safeEncodeAsync(this, data, params);
  },
  async safeDecodeAsync(data, params) {
    return safeDecodeAsync(this, data, params);
  },
  toJSONSchema(params) {
    return createToJSONSchemaMethod(this, {})(params);
  },
  get description() {
    return globalRegistry.get(this)?.description;
  },
  get _def() {
    return this._zod.def;
  }
});
var _ZodString = /* @__PURE__ */ $constructor("_ZodString", (inst, def) => {
  $ZodString.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
}, /* @__PURE__ */ derived({
  format: (inst) => aggregateChecks(inst).format ?? null,
  minLength: (inst) => aggregateChecks(inst).minimum ?? null,
  maxLength: (inst) => aggregateChecks(inst).maximum ?? null
}, {
  regex(...args) {
    return this.check(_regex(...args));
  },
  includes(...args) {
    return this.check(_includes(...args));
  },
  startsWith(...args) {
    return this.check(_startsWith(...args));
  },
  endsWith(...args) {
    return this.check(_endsWith(...args));
  },
  min(...args) {
    return this.check(_minLength(...args));
  },
  max(...args) {
    return this.check(_maxLength(...args));
  },
  length(...args) {
    return this.check(_length(...args));
  },
  nonempty(...args) {
    return this.check(_minLength(1, ...args));
  },
  lowercase(params) {
    return this.check(_lowercase(params));
  },
  uppercase(params) {
    return this.check(_uppercase(params));
  },
  trim() {
    return this.check(_trim());
  },
  normalize(...args) {
    return this.check(_normalize(...args));
  },
  toLowerCase() {
    return this.check(_toLowerCase());
  },
  toUpperCase() {
    return this.check(_toUpperCase());
  },
  slugify() {
    return this.check(_slugify());
  }
}));
var ZodString = /* @__PURE__ */ $constructor("ZodString", (inst, def) => {
  $ZodString.init(inst, def);
  _ZodString.init(inst, def);
}, {
  email(params) {
    return this.check(_email(ZodEmail, params));
  },
  url(params) {
    return this.check(_url(ZodURL, params));
  },
  jwt(params) {
    return this.check(_jwt(ZodJWT, params));
  },
  emoji(params) {
    return this.check(_emoji2(ZodEmoji, params));
  },
  guid(params) {
    return this.check(_guid(ZodGUID, params));
  },
  uuid(params) {
    return this.check(_uuid(ZodUUID, params));
  },
  uuidv4(params) {
    return this.check(_uuidv4(ZodUUID, params));
  },
  uuidv6(params) {
    return this.check(_uuidv6(ZodUUID, params));
  },
  uuidv7(params) {
    return this.check(_uuidv7(ZodUUID, params));
  },
  nanoid(params) {
    return this.check(_nanoid(ZodNanoID, params));
  },
  cuid(params) {
    return this.check(_cuid(ZodCUID, params));
  },
  cuid2(params) {
    return this.check(_cuid2(ZodCUID2, params));
  },
  ulid(params) {
    return this.check(_ulid(ZodULID, params));
  },
  base64(params) {
    return this.check(_base64(ZodBase64, params));
  },
  base64url(params) {
    return this.check(_base64url(ZodBase64URL, params));
  },
  xid(params) {
    return this.check(_xid(ZodXID, params));
  },
  ksuid(params) {
    return this.check(_ksuid(ZodKSUID, params));
  },
  ipv4(params) {
    return this.check(_ipv4(ZodIPv4, params));
  },
  ipv6(params) {
    return this.check(_ipv6(ZodIPv6, params));
  },
  cidrv4(params) {
    return this.check(_cidrv4(ZodCIDRv4, params));
  },
  cidrv6(params) {
    return this.check(_cidrv6(ZodCIDRv6, params));
  },
  e164(params) {
    return this.check(_e164(ZodE164, params));
  },
  datetime(params) {
    return this.check(_isoDateTime(ZodISODateTime, params));
  },
  date(params) {
    return this.check(_isoDate(ZodISODate, params));
  },
  time(params) {
    return this.check(_isoTime(ZodISOTime, params));
  },
  duration(params) {
    return this.check(_isoDuration(ZodISODuration, params));
  }
});
function string2(params) {
  return _string(ZodString, params);
}
var ZodStringFormat = /* @__PURE__ */ $constructor("ZodStringFormat", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  _ZodString.init(inst, def);
});
var ZodISODateTime = /* @__PURE__ */ $constructor("ZodISODateTime", (inst, def) => {
  $ZodISODateTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISODate = /* @__PURE__ */ $constructor("ZodISODate", (inst, def) => {
  $ZodISODate.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISOTime = /* @__PURE__ */ $constructor("ZodISOTime", (inst, def) => {
  $ZodISOTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISODuration = /* @__PURE__ */ $constructor("ZodISODuration", (inst, def) => {
  $ZodISODuration.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodEmail = /* @__PURE__ */ $constructor("ZodEmail", (inst, def) => {
  $ZodEmail.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodGUID = /* @__PURE__ */ $constructor("ZodGUID", (inst, def) => {
  $ZodGUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodUUID = /* @__PURE__ */ $constructor("ZodUUID", (inst, def) => {
  $ZodUUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodURL = /* @__PURE__ */ $constructor("ZodURL", (inst, def) => {
  $ZodURL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodEmoji = /* @__PURE__ */ $constructor("ZodEmoji", (inst, def) => {
  $ZodEmoji.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodNanoID = /* @__PURE__ */ $constructor("ZodNanoID", (inst, def) => {
  $ZodNanoID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCUID = /* @__PURE__ */ $constructor("ZodCUID", (inst, def) => {
  $ZodCUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCUID2 = /* @__PURE__ */ $constructor("ZodCUID2", (inst, def) => {
  $ZodCUID2.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodULID = /* @__PURE__ */ $constructor("ZodULID", (inst, def) => {
  $ZodULID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodXID = /* @__PURE__ */ $constructor("ZodXID", (inst, def) => {
  $ZodXID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodKSUID = /* @__PURE__ */ $constructor("ZodKSUID", (inst, def) => {
  $ZodKSUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodIPv4 = /* @__PURE__ */ $constructor("ZodIPv4", (inst, def) => {
  $ZodIPv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodIPv6 = /* @__PURE__ */ $constructor("ZodIPv6", (inst, def) => {
  $ZodIPv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCIDRv4 = /* @__PURE__ */ $constructor("ZodCIDRv4", (inst, def) => {
  $ZodCIDRv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCIDRv6 = /* @__PURE__ */ $constructor("ZodCIDRv6", (inst, def) => {
  $ZodCIDRv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodBase64 = /* @__PURE__ */ $constructor("ZodBase64", (inst, def) => {
  $ZodBase64.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodBase64URL = /* @__PURE__ */ $constructor("ZodBase64URL", (inst, def) => {
  $ZodBase64URL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodE164 = /* @__PURE__ */ $constructor("ZodE164", (inst, def) => {
  $ZodE164.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodJWT = /* @__PURE__ */ $constructor("ZodJWT", (inst, def) => {
  $ZodJWT.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodNumber = /* @__PURE__ */ $constructor("ZodNumber", (inst, def) => {
  $ZodNumber.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
  inst.isFinite = true;
}, /* @__PURE__ */ derived({
  minValue: (inst) => {
    const { minimum, exclusiveMinimum } = aggregateChecks(inst);
    return Math.max(minimum ?? Number.NEGATIVE_INFINITY, exclusiveMinimum ?? Number.NEGATIVE_INFINITY);
  },
  maxValue: (inst) => {
    const { maximum, exclusiveMaximum } = aggregateChecks(inst);
    return Math.min(maximum ?? Number.POSITIVE_INFINITY, exclusiveMaximum ?? Number.POSITIVE_INFINITY);
  },
  isInt: (inst) => {
    const { isInt, multipleOf } = aggregateChecks(inst);
    return !!isInt || !!multipleOf?.some(Number.isSafeInteger);
  },
  format: (inst) => aggregateChecks(inst).format ?? null
}, {
  gt(value, params) {
    return this.check(_gt(value, params));
  },
  gte(value, params) {
    return this.check(_gte(value, params));
  },
  min(value, params) {
    return this.check(_gte(value, params));
  },
  lt(value, params) {
    return this.check(_lt(value, params));
  },
  lte(value, params) {
    return this.check(_lte(value, params));
  },
  max(value, params) {
    return this.check(_lte(value, params));
  },
  int(params) {
    return this.check(int(params));
  },
  safe(params) {
    return this.check(int(params));
  },
  positive(params) {
    return this.check(_gt(0, params));
  },
  nonnegative(params) {
    return this.check(_gte(0, params));
  },
  negative(params) {
    return this.check(_lt(0, params));
  },
  nonpositive(params) {
    return this.check(_lte(0, params));
  },
  multipleOf(value, params) {
    return this.check(_multipleOf(value, params));
  },
  step(value, params) {
    return this.check(_multipleOf(value, params));
  },
  finite() {
    return this;
  }
}));
function number2(params) {
  return _number(ZodNumber, params);
}
var ZodNumberFormat = /* @__PURE__ */ $constructor("ZodNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodNumber.init(inst, def);
});
function int(params) {
  return _int(ZodNumberFormat, params);
}
var ZodBoolean = /* @__PURE__ */ $constructor("ZodBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
});
function boolean2(params) {
  return _boolean(ZodBoolean, params);
}
var ZodBigInt = /* @__PURE__ */ $constructor("ZodBigInt", (inst, def) => {
  $ZodBigInt.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => bigintProcessor(inst, ctx, json, params);
}, /* @__PURE__ */ derived({
  minValue: (inst) => aggregateChecks(inst).minimum ?? null,
  maxValue: (inst) => aggregateChecks(inst).maximum ?? null,
  format: (inst) => aggregateChecks(inst).format ?? null
}, {
  gte(value, params) {
    return this.check(_gte(value, params));
  },
  min(value, params) {
    return this.check(_gte(value, params));
  },
  gt(value, params) {
    return this.check(_gt(value, params));
  },
  lt(value, params) {
    return this.check(_lt(value, params));
  },
  lte(value, params) {
    return this.check(_lte(value, params));
  },
  max(value, params) {
    return this.check(_lte(value, params));
  },
  positive(params) {
    return this.check(_gt(BigInt(0), params));
  },
  negative(params) {
    return this.check(_lt(BigInt(0), params));
  },
  nonpositive(params) {
    return this.check(_lte(BigInt(0), params));
  },
  nonnegative(params) {
    return this.check(_gte(BigInt(0), params));
  },
  multipleOf(value, params) {
    return this.check(_multipleOf(value, params));
  }
}));
var ZodUnknown = /* @__PURE__ */ $constructor("ZodUnknown", (inst, def) => {
  $ZodUnknown.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => unknownProcessor(inst, ctx, json, params);
});
function unknown() {
  return _unknown(ZodUnknown);
}
var ZodNever = /* @__PURE__ */ $constructor("ZodNever", (inst, def) => {
  $ZodNever.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
});
function never(params) {
  return _never(ZodNever, params);
}
var ZodDate = /* @__PURE__ */ $constructor("ZodDate", (inst, def) => {
  $ZodDate.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => dateProcessor(inst, ctx, json, params);
  inst.min = (value, params) => inst.check(_gte(value, params));
  inst.max = (value, params) => inst.check(_lte(value, params));
}, /* @__PURE__ */ derived({
  minDate: (inst) => {
    const { minimum } = aggregateChecks(inst);
    return minimum ? new Date(minimum) : null;
  },
  maxDate: (inst) => {
    const { maximum } = aggregateChecks(inst);
    return maximum ? new Date(maximum) : null;
  }
}, {}));
var ZodArray = /* @__PURE__ */ $constructor("ZodArray", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodArray.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
  inst.element = def.element;
}, {
  min(n, params) {
    return this.check(_minLength(n, params));
  },
  nonempty(params) {
    return this.check(_minLength(1, params));
  },
  max(n, params) {
    return this.check(_maxLength(n, params));
  },
  length(n, params) {
    return this.check(_length(n, params));
  },
  unwrap() {
    return this.element;
  }
});
function array(element, params) {
  return _array(ZodArray, element, params);
}
var ZodObject = /* @__PURE__ */ $constructor("ZodObject", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodObjectJIT.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
  installLazyProp(inst, "shape", (self2) => self2._zod.def.shape, false);
}, {
  keyof() {
    return _enum(Object.keys(this._zod.def.shape));
  },
  catchall(catchall) {
    return this.clone(mergeDefs(this._zod.def, { catchall }));
  },
  passthrough() {
    return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
  },
  loose() {
    return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
  },
  strict() {
    return this.clone(mergeDefs(this._zod.def, { catchall: never() }));
  },
  strip() {
    return this.clone(mergeDefs(this._zod.def, { catchall: undefined }));
  },
  extend(incoming) {
    return extend(this, incoming);
  },
  safeExtend(incoming) {
    return safeExtend(this, incoming);
  },
  merge(other) {
    return merge(this, other);
  },
  pick(mask) {
    return pick(this, mask);
  },
  omit(mask) {
    return omit(this, mask);
  },
  partial(...args) {
    return partial(ZodOptional, this, args[0]);
  },
  exactPartial(...args) {
    return partial(ZodExactOptional, this, args[0], "exactPartial");
  },
  required(...args) {
    return required(ZodNonOptional, this, args[0]);
  }
});
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...normalizeParams(params)
  };
  return new ZodObject(def);
}
var ZodUnion = /* @__PURE__ */ $constructor("ZodUnion", (inst, def) => {
  $ZodUnion.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
  inst.options = def.options;
});
function union(options, params) {
  return new ZodUnion({
    type: "union",
    options,
    ...normalizeParams(params)
  });
}
var ZodDiscriminatedUnion = /* @__PURE__ */ $constructor("ZodDiscriminatedUnion", (inst, def) => {
  ZodUnion.init(inst, def);
  $ZodDiscriminatedUnion.init(inst, def);
});
function discriminatedUnion(discriminator, options, params) {
  return new ZodDiscriminatedUnion({
    type: "union",
    options,
    discriminator,
    ...normalizeParams(params)
  });
}
var ZodIntersection = /* @__PURE__ */ $constructor("ZodIntersection", (inst, def) => {
  $ZodIntersection.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
});
function intersection(left, right) {
  return new ZodIntersection({
    type: "intersection",
    left,
    right
  });
}
var ZodEnum = /* @__PURE__ */ $constructor("ZodEnum", (inst, def) => {
  $ZodEnum.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
  inst.enum = def.entries;
  inst.options = [...inst._zod.values];
  const keys = new Set(Object.keys(def.entries));
  inst.extract = (values, params) => {
    const newEntries = {};
    for (const value of values) {
      if (keys.has(value)) {
        newEntries[value] = def.entries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...normalizeParams(params),
      entries: newEntries
    });
  };
  inst.exclude = (values, params) => {
    const newEntries = { ...def.entries };
    for (const value of values) {
      if (keys.has(value)) {
        delete newEntries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...normalizeParams(params),
      entries: newEntries
    });
  };
});
function _enum(values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new ZodEnum({
    type: "enum",
    entries,
    ...normalizeParams(params)
  });
}
var ZodLiteral = /* @__PURE__ */ $constructor("ZodLiteral", (inst, def) => {
  $ZodLiteral.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => literalProcessor(inst, ctx, json, params);
  inst.values = new Set(def.values);
  Object.defineProperty(inst, "value", {
    get() {
      if (def.values.length > 1) {
        throw new Error("This schema contains multiple valid literal values. Use `.values` instead.");
      }
      return def.values[0];
    }
  });
});
function literal(value, params) {
  return new ZodLiteral({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...normalizeParams(params)
  });
}
var ZodTransform = /* @__PURE__ */ $constructor("ZodTransform", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodTransform.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
  inst._zod.parse = (payload, _ctx) => {
    if (_ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = inst);
        payload.issues.push(issue(_issue));
      }
    };
    const output = def.transform(payload.value, payload);
    if (output instanceof Promise) {
      return output.then((output) => {
        payload.value = output;
        return payload;
      });
    }
    payload.value = output;
    return payload;
  };
});
function transform(fn) {
  return new ZodTransform({
    type: "transform",
    transform: fn
  });
}
var ZodOptional = /* @__PURE__ */ $constructor("ZodOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
  return new ZodOptional({
    type: "optional",
    innerType
  });
}
var ZodExactOptional = /* @__PURE__ */ $constructor("ZodExactOptional", (inst, def) => {
  $ZodExactOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
  return new ZodExactOptional({
    type: "optional",
    innerType
  });
}
var ZodNullable = /* @__PURE__ */ $constructor("ZodNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nullable(innerType) {
  return new ZodNullable({
    type: "nullable",
    innerType
  });
}
var ZodDefault = /* @__PURE__ */ $constructor("ZodDefault", (inst, def) => {
  $ZodDefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeDefault = inst.unwrap;
});
function _default(innerType, defaultValue) {
  return new ZodDefault({
    type: "default",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
var ZodPrefault = /* @__PURE__ */ $constructor("ZodPrefault", (inst, def) => {
  $ZodPrefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
  return new ZodPrefault({
    type: "prefault",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
var ZodNonOptional = /* @__PURE__ */ $constructor("ZodNonOptional", (inst, def) => {
  $ZodNonOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
  return new ZodNonOptional({
    type: "nonoptional",
    innerType,
    ...normalizeParams(params)
  });
}
var ZodCatch = /* @__PURE__ */ $constructor("ZodCatch", (inst, def) => {
  $ZodCatch.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeCatch = inst.unwrap;
});
function _catch(innerType, catchValue) {
  return new ZodCatch({
    type: "catch",
    innerType,
    catchValue: typeof catchValue === "function" ? catchValue : constantCatch(catchValue)
  });
}
var ZodPipe = /* @__PURE__ */ $constructor("ZodPipe", (inst, def) => {
  $ZodPipe.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
  inst.in = def.in;
  inst.out = def.out;
});
function pipe(in_, out) {
  return new ZodPipe({
    type: "pipe",
    in: in_,
    out
  });
}
var ZodReadonly = /* @__PURE__ */ $constructor("ZodReadonly", (inst, def) => {
  $ZodReadonly.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
  return new ZodReadonly({
    type: "readonly",
    innerType
  });
}
var ZodCustom = /* @__PURE__ */ $constructor("ZodCustom", (inst, def) => {
  $ZodCustom.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
});
function refine(fn, _params = {}) {
  return _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
  return _superRefine(fn, params);
}
// node_modules/zod/v4/classic/coerce.js
function string3(params) {
  return _coercedString(ZodString, params);
}
function number3(params) {
  return _coercedNumber(ZodNumber, params);
}
function boolean3(params) {
  return _coercedBoolean(ZodBoolean, params);
}
function bigint2(params) {
  return _coercedBigint(ZodBigInt, params);
}
function date2(params) {
  return _coercedDate(ZodDate, params);
}
// src/contract.ts
var id = string2().regex(/^[\w-]{1,64}$/);
var line = string2().trim().max(1000).regex(/^\P{Cc}*$/u, "Remove the line breaks and control characters.");
var size = { cols: number2().int().min(1).max(1000), rows: number2().int().min(1).max(1000) };
var serverFields = {
  id,
  name: line,
  host: line.min(1, "Enter a host name or IP address.").regex(/^[^\s@/-][^\s@/]*$/, "Enter only the host name or IP address."),
  port: number2({ error: "Enter a port from 1 to 65535." }).int("Enter a port from 1 to 65535.").min(1, "Enter a port from 1 to 65535.").max(65535, "Enter a port from 1 to 65535."),
  user: line.min(1, "Enter a user name."),
  auth: _enum(["key", "password", "agent"]),
  keyPath: line,
  folder: line,
  jumpId: id.nullable().default(null)
};
var stateRequest = object({ directory: string2().nullable() });
var saveRequest = object({
  ...serverFields,
  directory: string2().nullable(),
  probe: id.nullable().default(null),
  secret: discriminatedUnion("kind", [
    object({ kind: literal("keep") }),
    object({ kind: literal("forget") }),
    object({ kind: literal("set"), value: string2().min(1, "Type it here, or untick Save.") })
  ])
}).refine(({ auth, keyPath }) => auth !== "key" || keyPath, { path: ["keyPath"], message: "Choose a key or type its path.", when: () => true }).refine(({ auth, secret }) => auth !== "agent" || secret.kind !== "set", { path: ["secret"], message: "SSH agent sign-in does not use a password." }).refine(({ auth, keyPath }) => auth !== "agent" || keyPath === "", { path: ["keyPath"], message: "SSH agent sign-in does not use a key file." });
var probeStartRequest = object({
  id,
  probe: id,
  host: serverFields.host,
  port: serverFields.port,
  user: serverFields.user,
  auth: serverFields.auth,
  keyPath: serverFields.keyPath,
  secret: discriminatedUnion("kind", [object({ kind: literal("none") }), object({ kind: literal("saved") }), object({ kind: literal("typed"), value: string2().min(1) })]),
  acceptFingerprint: string2().min(1).nullable().default(null),
  jumpId: id.nullable().default(null),
  jumpSecret: discriminatedUnion("kind", [object({ kind: literal("none") }), object({ kind: literal("typed"), value: string2().min(1), identity: string2().min(1) })]).default({ kind: "none" })
}).refine(({ auth, keyPath }) => auth !== "key" || keyPath, { path: ["keyPath"], message: "Choose a key or type its path.", when: () => true });
var probeListRequest = object({ probe: id, path: string2() });
var probeCloseRequest = object({ probe: id, keepTrust: boolean2().default(false) });
var serverRequest = object({ id });
var connectRequest = object({ id, secret: object({ value: string2(), isSaved: boolean2() }).nullable(), challenge: id.nullable().default(null) });
var filesRequest = object({ id, path: string2() });
var fileName = string2().refine((name) => !["", ".", ".."].includes(name) && !/[/\0]/.test(name), "A name cannot be empty, . or .., or hold /.");
var item = { id, folder: string2().startsWith("/"), name: fileName };
var renameRequest = object({ ...item, newName: fileName });
var nameRequest = object(item);
var deleteRequest = object({ ...item, kind: _enum(["file", "folder", "link", "other"]) });
var uploadCheckRequest = object({ id, folder: string2().min(1), names: array(fileName) });
var uploadRequest = object({
  id,
  folder: string2().min(1),
  files: array(object({ name: fileName, size: number2().int().min(0) })).min(1),
  replace: array(object({ name: string2(), version: string2() }))
});
var partQuery = object({ transfer: id, file: exports_coerce.number().int().min(0), offset: exports_coerce.number().int().min(0) });
var fileSaveQuery = object({
  id,
  path: string2().startsWith("/"),
  version: string2().regex(/^[0-9a-f]{64}$/),
  lineEnding: _enum(["lf", "crlf", "none"]),
  bom: _enum(["0", "1"]),
  overwrite: _enum(["0", "1"]).default("0")
});
var terminalLogQuery = object({ server: string2().max(1000) });
var localRequest = object({ folder: string2().nullable() });
var localFolderRequest = object({ folder: string2().startsWith("/"), name: fileName });
var downloadRequest = object({ id, path: string2(), folder: string2().startsWith("/"), isReplacing: boolean2() });
var transferRequest = object({ id });
var keyRequest = object({ path: line });
var trustRequest = object({ id, fingerprint: string2() });
var readRequest = object({ id, shell: id, after: number2().int().min(0) });
var inputRequest = object({ id, shell: id, viewer: id, ...size, data: string2() });
var sizeRequest = object({ id, shell: id, viewer: id, ...size, isFocused: boolean2() });
var storeSchema = object({
  version: literal(1),
  lastFolder: string2().nullable().default(null),
  servers: array(object({
    ...serverFields,
    auth: serverFields.auth.default("key"),
    hasSecret: boolean2().default(false),
    secretRevision: number2().int().min(0).default(0),
    project: string2().nullable(),
    trust: object({ type: string2(), fingerprint: string2(), at: number2() }).nullable()
  }))
});
var jumpInfoOf = (server) => ({
  id: server.id,
  name: server.name,
  host: server.host,
  port: server.port,
  user: server.user,
  auth: server.auth,
  keyPath: server.keyPath,
  hasSecret: server.hasSecret,
  trust: server.trust,
  jumpId: server.jumpId
});
var jumpIdentityOf = (jump) => JSON.stringify([jump.id, jump.host, jump.port, jump.user, jump.auth, jump.keyPath, jump.trust?.fingerprint ?? null]);

// src/service/connections.ts
var import_ssh23 = __toESM(require_lib2(), 1);
import { createHash, randomUUID as randomUUID2 } from "node:crypto";
import { readFile as readFile2 } from "node:fs/promises";

// src/service/agent.ts
var import_ssh2 = __toESM(require_lib2(), 1);
import { createConnection } from "node:net";
function agentSocketPath() {
  const path = process.env.SSH_AUTH_SOCK;
  return path ? path : null;
}
function canReachAgent(path) {
  return new Promise((resolve) => {
    const socket = createConnection(path);
    let isDone = false;
    const finish = (isOpen) => {
      if (isDone)
        return;
      isDone = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(isOpen);
    };
    const timer = setTimeout(() => finish(false), 1000);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

class CancellableAgent extends import_ssh2.BaseAgent {
  path;
  requests = new Set;
  isClosed = false;
  constructor(path) {
    super();
    this.path = path;
  }
  request(start, done) {
    if (this.isClosed) {
      done(new Error("The SSH agent request was cancelled."));
      return;
    }
    const socket = createConnection(this.path);
    const protocol = new import_ssh2.AgentProtocol(true);
    let isFinished = false;
    const finish = (error, result) => {
      if (isFinished)
        return;
      isFinished = true;
      this.requests.delete(finish);
      socket.destroy();
      protocol.destroy();
      done(error, result);
    };
    this.requests.add(finish);
    const fail = () => finish(new Error("The SSH agent did not answer."));
    socket.once("error", fail);
    socket.once("close", fail);
    protocol.once("error", fail);
    protocol.once("close", fail);
    protocol.pipe(socket).pipe(protocol);
    start(protocol, (error, result) => finish(error, result));
  }
  close() {
    if (this.isClosed)
      return;
    this.isClosed = true;
    const pending = [...this.requests];
    this.requests.clear();
    for (const finish of pending)
      finish(new Error("The SSH agent request was cancelled."));
  }
  getIdentities(callback) {
    this.request((protocol, finish) => {
      protocol.getIdentities((error, keys) => finish(error ?? null, keys));
    }, (error, keys) => callback(error ?? undefined, keys));
  }
  sign(pubKey, data, options, callback) {
    const isOptions = typeof options !== "function";
    const done = typeof options === "function" ? options : callback;
    const settings = isOptions ? options : undefined;
    if (!done)
      return;
    this.request((protocol, finish) => {
      protocol.sign(pubKey, data, settings, (error, signature) => finish(error ?? null, signature));
    }, (error, signature) => done(error, signature));
  }
}

// src/service/errors.ts
class ServiceError extends Error {
  code;
  fields;
  constructor(code, message, fields) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}
var messageOf = (error) => error instanceof Error ? error.message : String(error);
// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = new WeakMap;
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending = timers.get(target);
    if (pending !== undefined)
      clearTimeout(pending);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1000));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;
// node_modules/@openchamber/sdk/dist/manifest.js
var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);
// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_IDLE_MS = 10 * 60000;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);
// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 30000;
var SERVICE_SCHEDULE_IDLE_MS = 10 * 60000;
var MENTIONS_IDLE_MS = 10 * 60000;
class ServiceHostError extends Error {
  code;
  status;
  constructor(message, code, status) {
    super(message);
    this.name = "ServiceHostError";
    this.code = code;
    this.status = status;
  }
}
var createServiceHost = ({ env }) => {
  const call = async (method, input) => {
    const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
    const token = env.OPENCHAMBER_SERVICE_TOKEN;
    if (!base || !token)
      throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ method, input }),
        signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
      });
    } catch {
      throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
    }
    const body = await response.json().catch(() => null);
    if (response.ok && body?.result !== undefined)
      return body.result;
    throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
  };
  return {
    sessions: {
      start: (input) => call("sessions.start", input),
      send: (sessionId, prompt) => call("sessions.send", { sessionId, prompt }),
      retry: (sessionId) => call("sessions.retry", { sessionId }),
      status: (sessionId) => call("sessions.status", { sessionId }),
      lastReply: (sessionId) => call("sessions.lastReply", { sessionId }),
      stop: (sessionId) => call("sessions.stop", { sessionId }),
      answerPermission: (sessionId, requestId, answer) => call("sessions.answerPermission", { sessionId, requestId, ...answer }),
      answerForm: (sessionId, formId, values, message) => call("sessions.answerForm", { sessionId, formId, values, ...message === undefined ? {} : { message } })
    },
    setInstructions: (directory, text) => call("instructions.set", { directory, text }),
    emit: (topic, data) => call("panels.emit", { topic, data }),
    readSettings: () => call("settings.read", {}).then(({ settings }) => settings),
    readLocale: () => call("locale.read", {}).then(({ locale }) => locale),
    opencodePlugin: {
      getOptions: () => call("opencodePlugin.getOptions", {}),
      setOptions: (options, update) => {
        const input = { options };
        if (update?.unset !== undefined)
          input.unset = update.unset;
        if (update?.replace !== undefined)
          input.replace = update.replace;
        return call("opencodePlugin.setOptions", input);
      }
    },
    needsConfiguration: (message) => call("status.set", { needsConfiguration: message }),
    setMark: (target, mark) => call("marks.set", { target, mark }),
    notify: (input) => call("notifications.send", input),
    providerAccounts: {
      list: () => call("providerAccounts.list", {}).then(({ providers }) => providers),
      activate: (input) => call("providerAccounts.activate", input)
    }
  };
};
// node_modules/@openchamber/sdk/dist/file-editor.js
var patternExpressions = new Map;
// node_modules/@openchamber/sdk/dist/opencode-plugin.js
var RESERVED_OPTION_KEYS = new Set(["prototype", "constructor"]);
// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 60000;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "TOO_MANY_NOTIFICATIONS",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);
var HOST_PUSH_TYPES = new Set([
  "workspace",
  "shells",
  "knowledge",
  "workflow-runs",
  "ready",
  "directory",
  "session",
  "connection",
  "settings",
  "opencode-plugin-options",
  "session-lifecycle",
  "item",
  "resolve",
  "action",
  "service-event",
  "status-control-event",
  "popover-closed",
  "file-open",
  "file-snapshot",
  "file-saved",
  "generate-late",
  "microphone-audio",
  "microphone-ended"
]);
// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_IDLE_MS = 10 * 60000;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 60000;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 60000;
var TRACKER_PROVIDER_IDLE_MS = 10 * 60000;
var QUOTA_PROVIDER_IDLE_MS = 10 * 60000;
// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);
// src/service/events.ts
var host = createServiceHost({ env: process.env });
var INTERVAL = 40;
var next = { terminals: {}, isStateChanged: false };
var timer = null;
var sentAt = 0;
function send() {
  timer = null;
  sentAt = Date.now();
  const event = next;
  next = { terminals: {}, isStateChanged: false };
  host.emit("changed", event).catch(() => {});
}
function schedule() {
  timer ??= setTimeout(send, Math.max(0, sentAt + INTERVAL - Date.now()));
}
function warn(message) {
  host.emit("warning", message).catch(() => {});
}
function announceState() {
  next.isStateChanged = true;
  schedule();
}
function announceOutput(id, end) {
  next.terminals[id] = end;
  schedule();
}

// src/service/secrets.ts
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";

// src/service/command.ts
import { execFile } from "node:child_process";
function runCommand(command, args, options) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("OPENCHAMBER_")));
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted)
      return reject(Object.assign(new Error("The command was cancelled."), { code: "ABORT_ERR" }));
    const child = execFile(command, args, { cwd: options.cwd, timeout: options.timeout, env, signal: options.signal }, (error, stdout, stderr) => {
      options.signal?.removeEventListener("abort", abort);
      if (error)
        reject(Object.assign(error, { stderr }));
      else
        resolve(stdout);
    });
    const abort = () => child.kill();
    options.signal?.addEventListener("abort", abort, { once: true });
    child.stdin?.on("error", () => {});
    child.stdin?.end(options.input);
  });
}

// src/service/secrets.ts
var attributes = (id) => ["service", "openchamber-remote-ssh", "server", id];
var canSaveSecrets = () => (process.env.PATH ?? "").split(delimiter).some((folder) => existsSync(join(folder, "secret-tool")));
async function readSecret(id, timeoutMs = 60000, signal) {
  try {
    return await runCommand("secret-tool", ["lookup", ...attributes(id)], { timeout: timeoutMs, signal });
  } catch {
    return null;
  }
}
var report = (what, code) => console.error(`failed to ${what} a password in the system keyring: secret-tool ended with ${code}`);
var codeOf = (error) => error instanceof Error && "code" in error ? error.code : null;
async function storeSecret(id, name, value) {
  try {
    await runCommand("secret-tool", ["store", `--label=Remote SSH: ${name}`, ...attributes(id)], { input: value, timeout: 1e4 });
    return true;
  } catch (error) {
    report("save", codeOf(error));
    return false;
  }
}
async function clearSecret(id) {
  try {
    await runCommand("secret-tool", ["clear", ...attributes(id)], { timeout: 4000 });
    return true;
  } catch (error) {
    if (codeOf(error) === 1 && error instanceof Error && "stderr" in error && error.stderr === "")
      return true;
    report("delete", codeOf(error));
    return false;
  }
}

// src/service/server-lock.ts
var isLocked = false;
var waiters = [];
var createRelease = () => {
  let isReleased = false;
  return () => {
    if (isReleased)
      return;
    isReleased = true;
    const next = waiters.shift();
    if (next) {
      next.cleanup();
      next.resolve(createRelease());
    } else {
      isLocked = false;
    }
  };
};
function tryServerChange() {
  if (isLocked)
    return null;
  isLocked = true;
  return createRelease();
}
function acquireServerChange(options = {}) {
  if (options.signal?.aborted)
    return Promise.reject(Object.assign(new Error("The wait was cancelled."), { code: "ABORT" }));
  if (!isLocked) {
    isLocked = true;
    return Promise.resolve(createRelease());
  }
  return new Promise((resolve, reject) => {
    let timer;
    const waiter = {
      resolve,
      cleanup: () => {
        if (timer)
          clearTimeout(timer);
        options.signal?.removeEventListener("abort", onAbort);
      }
    };
    const remove = () => {
      const index = waiters.indexOf(waiter);
      if (index >= 0)
        waiters.splice(index, 1);
    };
    const fail = (code) => {
      waiter.cleanup();
      remove();
      reject(Object.assign(new Error(code === "TIMEOUT" ? "The server change did not finish in time." : "The wait was cancelled."), { code }));
    };
    const onAbort = () => fail("ABORT");
    waiters.push(waiter);
    options.signal?.addEventListener("abort", onAbort, { once: true });
    if (options.timeoutMs !== undefined)
      timer = setTimeout(() => fail("TIMEOUT"), options.timeoutMs);
  });
}

// src/service/store.ts
import { existsSync as existsSync2, readFileSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import { join as join2 } from "node:path";
var dataFolder = process.env.OPENCHAMBER_SERVICE_DATA_DIR ?? "";
if (!dataFolder)
  throw new Error("OPENCHAMBER_SERVICE_DATA_DIR must be set");
var file = join2(dataFolder, "servers.json");
var store = { servers: [], lastFolder: null };
var isBroken = false;
try {
  if (existsSync2(file))
    store = storeSchema.parse(JSON.parse(readFileSync(file, "utf8")));
} catch (error) {
  isBroken = true;
  console.error(`failed to read ${file}: ${messageOf(error)}`);
}
function readServers() {
  if (isBroken)
    throw new ServiceError("BAD_STORE", `Your saved servers could not be read. Repair or remove ${file}, then restart OpenChamber.`);
  return store.servers;
}
function readLastFolder() {
  readServers();
  return store.lastFolder;
}
function findServer(id) {
  const server = readServers().find((candidate) => candidate.id === id);
  if (!server)
    throw new ServiceError("NOT_FOUND", "This server was removed.");
  return server;
}
var isSameTarget = (one, other) => ["host", "port", "user", "auth", "keyPath"].every((field) => one[field] === other[field]);
var lastWrite = Promise.resolve();
function change(update) {
  const write = lastWrite.then(async () => {
    readServers();
    const next = { ...store, ...update(store) };
    await writeFile(`${file}.new`, JSON.stringify({ version: 1, ...next }, null, 2), { mode: 384 });
    await rename(`${file}.new`, file);
    store = next;
  });
  lastWrite = write.catch(() => {});
  return write;
}
var changeServers = (update) => change(({ servers }) => ({ servers: update(servers) }));
var saveLastFolder = (lastFolder) => change(() => ({ lastFolder }));

// src/service/jump.ts
var jumpDisplayName = (jump) => jump.name || jump.host;
function jumpProblem(servers, id, jumpId) {
  if (jumpId === null)
    return null;
  if (jumpId === id)
    return "A server cannot use itself as its jump host.";
  const jump = servers.find((server) => server.id === jumpId);
  if (!jump)
    return "Choose a saved server as the jump host.";
  if (jump.jumpId !== null)
    return "A jump host cannot use another jump host.";
  if (jump.trust === null)
    return `Connect to ${jumpDisplayName(jump)} once to trust it before using it as a jump host.`;
  if (servers.some((server) => server.id !== id && server.jumpId === id))
    return "This server is used as a jump host, so it cannot use another jump host.";
  return null;
}
function jumpMissing() {
  return ["Jump host not found", "The saved jump host for this server is missing. Edit server to choose another jump host or none."];
}
function jumpNotTrusted(jump) {
  return ["Jump host is not trusted", `Open ${jumpDisplayName(jump)} and connect once to trust it before using it as a jump host.`];
}
function jumpChangedFingerprint(jump) {
  return ["Jump host fingerprint changed", `The fingerprint of jump host ${jumpDisplayName(jump)} is different from the one you trusted. Open it and connect to check it before using it as a jump host.`];
}
function jumpUnavailable(jump) {
  return ["Could not use the jump host", `${jumpDisplayName(jump)} uses another jump host, which is not supported.`];
}
function jumpUnreachable(error, jump) {
  if (error.code === "ENOTFOUND" || error.code === "EAI_AGAIN") {
    return ["Could not find the jump host", `No server is known as ${jump.host} for the jump host ${jumpDisplayName(jump)}. Check the spelling and your network.`];
  }
  if (error.level === "client-timeout" || error.level === "client-socket" || error.code === "ETIMEDOUT" || error.code === "ECONNREFUSED" || error.code === "EHOSTUNREACH") {
    return ["Could not reach the jump host", `Jump host ${jumpDisplayName(jump)} did not answer at ${jump.host} on port ${jump.port}. Check the address, your network and any VPN.`];
  }
  return ["Could not connect to the jump host", `Jump host ${jumpDisplayName(jump)} at ${jump.host} on port ${jump.port} could not complete a connection. Check the address, the port and your network.`];
}
function jumpTimedOut(jump) {
  return ["Could not reach the jump host", `Jump host ${jumpDisplayName(jump)} did not answer at ${jump.host} on port ${jump.port}. Check the address, your network and any VPN.`];
}
function jumpKeyMissing(jump) {
  return ["Could not read the jump host key", `There is no readable key at ${jump.keyPath} for jump host ${jumpDisplayName(jump)}. Edit the jump host to choose another key.`];
}
function jumpKeyUnusable(jump) {
  return ["Could not read the jump host key", `${jump.keyPath} cannot be used for jump host ${jumpDisplayName(jump)}. Edit the jump host to choose another key.`];
}
function jumpKeyRefused(jump) {
  return ["Could not sign in to the jump host", `${jumpDisplayName(jump)} refused the key ${jump.keyPath} for the user ${jump.user}.`];
}
function jumpNotAllowed(jump) {
  return ["Could not sign in to the jump host", `Jump host ${jumpDisplayName(jump)} does not allow signing in with a password. Edit the jump host to choose another sign-in method.`];
}
function jumpAgentRefused(jump) {
  return ["Could not sign in to the jump host", `${jumpDisplayName(jump)} did not accept any key from the SSH agent for the user ${jump.user}.`];
}
function jumpAgentUnavailable(jump) {
  return ["Could not use the SSH agent for the jump host", `The SSH agent is not running, or it cannot be reached for jump host ${jumpDisplayName(jump)}. Start it and load your key, or edit the jump host to choose another sign-in method.`];
}
function jumpAgentFailure(jump) {
  return ["Could not use the SSH agent for the jump host", `The SSH agent did not sign with the key for jump host ${jumpDisplayName(jump)}. Try again, or edit the jump host to choose another sign-in method.`];
}
var AUTH_NOUN = { key: "the key", password: "the password", agent: "the agent key" };
function jumpSecondStep(jump) {
  return ["This sign-in is not supported yet", `Jump host ${jumpDisplayName(jump)} asks for something besides ${AUTH_NOUN[jump.auth]}, such as a second code.`];
}
function jumpClosed(jump) {
  return ["Could not connect through the jump host", `Jump host ${jumpDisplayName(jump)} closed the connection.`];
}
function jumpClosedBeforeTerminal(jump) {
  return ["Could not open a terminal", `Jump host ${jumpDisplayName(jump)} closed the connection before the terminal opened.`];
}
async function readJumpRecord(jumpId, options = {}) {
  const release = await acquireServerChange({ signal: options.signal, timeoutMs: options.waitTimeoutMs });
  try {
    const jump = readServers().find((server) => server.id === jumpId) ?? null;
    if (!jump)
      return { jump: null, secret: null };
    const needsSecret = jump.hasSecret && jump.auth !== "agent" && jumpIdentityOf(jump) !== options.typedIdentity;
    const secret = needsSecret ? await readSecret(jump.id, options.secretTimeoutMs ?? 3000, options.signal) : null;
    return { jump, secret };
  } finally {
    release();
  }
}

// src/service/ssh-config.ts
var import_ssh22 = __toESM(require_lib2(), 1);
import { existsSync as existsSync3, globSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join as join3, resolve } from "node:path";
var folder = join3(homedir(), ".ssh");
var config2 = join3(folder, "config");
var expandHome = (path) => path.replace(/^~(?=\/)/, homedir());
var shortenHome = (path) => path.startsWith(`${homedir()}/`) ? `~${path.slice(homedir().length)}` : path;
var needsPassphrase = (key) => {
  const parsed = import_ssh22.utils.parseKey(key);
  return parsed instanceof Error && parsed.message.includes("no passphrase given");
};
async function readNames(file, seen) {
  if (seen.has(file))
    return [];
  seen.add(file);
  const text = await readFile(file, "utf8").catch(() => "");
  const names = [];
  for (const line of text.split(`
`)) {
    const [, keyword, rest = ""] = /^\s*(host|include)(?:\s*=\s*|\s+)(.*)$/i.exec(line) ?? [];
    const words = [...rest.replace(/(^|\s)#.*$/, "").matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain ?? "");
    if (keyword?.toLowerCase() === "host")
      names.push(...words.filter((word) => !/[*?!]/.test(word)));
    if (keyword?.toLowerCase() === "include") {
      for (const pattern of words)
        for (const found of globSync(resolve(folder, expandHome(pattern))))
          names.push(...await readNames(found, seen));
    }
  }
  return names;
}
async function readHost(name) {
  const output = await runCommand("ssh", ["-F", config2, "-G", "--", name], { timeout: 5000 }).catch(() => null);
  if (output === null)
    return null;
  const values = output.split(`
`).map((line) => /^(\S+) (.*)$/.exec(line) ?? []);
  const all = (keyword) => values.filter(([, found]) => found === keyword).map(([, , value = ""]) => value);
  const isDirect = [...all("proxyjump"), ...all("proxycommand")].every((value) => value === "none");
  const key = all("identityfile").find((path) => existsSync3(expandHome(path)));
  return { name, host: all("hostname")[0] ?? name, port: Number(all("port")[0] ?? 22), user: all("user")[0] ?? "", keyPath: key ? shortenHome(key) : null, isSupported: isDirect };
}
async function readHosts() {
  const names = new Set(await readNames(config2, new Set));
  const hosts = await Promise.all([...names].map(readHost));
  return hosts.filter((host) => host !== null);
}
async function readKey(path) {
  const content = await readFile(expandHome(path)).catch(() => null);
  if (!content?.subarray(0, 100).includes("PRIVATE KEY"))
    return null;
  return { path, isEncrypted: needsPassphrase(content) };
}
async function readKeys() {
  const names = await readdir(folder).catch(() => []);
  const keys = await Promise.all(names.toSorted().map((name) => readKey(`~/.ssh/${name}`)));
  return keys.filter((key) => key !== null);
}

// src/service/terminal.ts
import { randomUUID } from "node:crypto";
import { StringDecoder } from "node:string_decoder";
var KEPT = 1e6;
var MAX_ANSWER = 256000;
var MAX_UNREAD = 500000;
var READER_GONE = 5000;
var endOf = (shell) => shell.start + shell.text.length;
function startCommand(folder) {
  const path = folder.replace(/^~(\/|$)/, "");
  if (!path)
    return null;
  const target = path.startsWith("/") ? path : `./${path}`;
  return `cd '${target.replace(/['\\]/g, "'\\$&'")}' 2>/dev/null; exec "$SHELL" -l`;
}
async function openShell(client, folder, onOutput, signal) {
  const pty = { term: "xterm-256color", cols: 80, rows: 24 };
  const command = startCommand(folder);
  const channel = await new Promise((resolve, reject) => {
    if (signal?.aborted)
      return reject(new Error("The connection was cancelled."));
    let isDone = false;
    const done = (error, opened) => {
      if (isDone) {
        if (opened)
          opened.close();
        return;
      }
      isDone = true;
      signal?.removeEventListener("abort", onAbort);
      if (error)
        reject(error);
      else
        resolve(opened);
    };
    const onAbort = () => {
      if (isDone)
        return;
      isDone = true;
      signal?.removeEventListener("abort", onAbort);
      reject(new Error("The connection was cancelled."));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    if (command)
      client.exec(command, { pty }, done);
    else
      client.shell(pty, done);
  });
  const shell = { id: randomUUID(), channel, text: "", start: 0, readTo: 0, readAt: 0, owner: null, cols: pty.cols, rows: pty.rows };
  const decoder = new StringDecoder("utf8");
  channel.on("data", (data) => {
    shell.text += decoder.write(data);
    if (shell.text.length > 2 * KEPT) {
      const cut = shell.text.length - KEPT;
      shell.text = shell.text.slice(cut);
      shell.start += cut;
    }
    holdBack(shell);
    onOutput(shell);
  });
  return shell;
}
function holdBack(shell) {
  if (shell.channel.isPaused() || endOf(shell) - shell.readTo < MAX_UNREAD || Date.now() - shell.readAt > READER_GONE)
    return;
  shell.channel.pause();
  const timer = setInterval(() => {
    const isCaughtUp = endOf(shell) - shell.readTo < MAX_UNREAD / 2;
    if (!isCaughtUp && Date.now() - shell.readAt < READER_GONE)
      return;
    clearInterval(timer);
    shell.channel.resume();
  }, 10);
}
function readShell(shell, { after }) {
  const from = Math.max(after, shell.start);
  const data = shell.text.slice(from - shell.start, from - shell.start + MAX_ANSWER);
  const seen = shell.readTo;
  shell.readTo = Math.max(seen, from + data.length);
  shell.readAt = Date.now();
  return { from, data, seen };
}
function writeShell(shell, request) {
  resizeShell(shell, { ...request, isFocused: true });
  shell.channel.write(request.data);
}
function resizeShell(shell, { viewer, cols, rows, isFocused }) {
  if (!isFocused && shell.owner !== null && shell.owner !== viewer)
    return;
  shell.owner = viewer;
  if (shell.cols === cols && shell.rows === rows)
    return;
  shell.cols = cols;
  shell.rows = rows;
  shell.channel.setWindow(rows, cols, 0, 0);
}

// src/service/connections.ts
var NOT_SAVED = "The password or passphrase was not saved, because the system keyring did not take it. You will be asked for it when you connect.";
var NOT_DELETED = "The password or passphrase could not be deleted from the system keyring. Delete it in your system's password app.";
var AGENT_UNAVAILABLE_MESSAGE = "The SSH agent is not running, or it cannot be reached. Start it and load your key, or choose Private key in Edit server.";
var agentRefusedMessage = (host, user) => `${host} did not accept any key from the SSH agent for the user ${user}. Load the right key in the agent, or choose Private key in Edit server.`;
var agentSignMessage = (host) => `The SSH agent did not sign with the key for ${host}. Try again, or choose Private key in Edit server.`;
var AUTH_NOUN2 = { key: "the key", password: "the password", agent: "the agent key" };
var secondStepMessage = (host, auth) => `${host} asks for something besides ${AUTH_NOUN2[auth]}, such as a second code.`;
var NETWORK_TIMEOUT = 20000;
var entries = new Map;
function entryOf(id) {
  const entry = entries.get(id) ?? {
    connection: { status: "idle" },
    attempt: null,
    client: null,
    agent: null,
    jumpClient: null,
    jumpChannel: null,
    jumpAgent: null,
    closing: new AbortController,
    shell: null,
    sftp: null,
    keyType: null,
    typed: null,
    typedRevision: null,
    jumpTyped: null,
    jumpTypedIdentity: null,
    challenge: null,
    jumpPromptIdentity: null,
    networkTimer: null
  };
  entries.set(id, entry);
  return entry;
}
function settle2(entry, connection) {
  const { client, agent, jumpClient, jumpChannel, jumpAgent } = entry;
  entry.attempt = null;
  entry.client = null;
  entry.agent = null;
  entry.jumpClient = null;
  entry.jumpChannel = null;
  entry.jumpAgent = null;
  entry.sftp = null;
  entry.challenge = null;
  entry.jumpPromptIdentity = null;
  if (entry.networkTimer) {
    clearTimeout(entry.networkTimer);
    entry.networkTimer = null;
  }
  entry.closing.abort();
  client?.end();
  agent?.close();
  jumpChannel?.close();
  jumpClient?.end();
  jumpAgent?.close();
  if (connection.status === "secret") {
    if (connection.jump) {
      entry.jumpTyped = null;
      entry.jumpTypedIdentity = null;
    } else {
      entry.typed = null;
      entry.typedRevision = null;
    }
  } else if (connection.status !== "trust") {
    entry.typed = null;
    entry.typedRevision = null;
    entry.jumpTyped = null;
    entry.jumpTypedIdentity = null;
  }
  const next = connection.status === "secret" ? { ...connection, challenge: randomUUID2() } : connection;
  entry.challenge = next.status === "secret" ? next.challenge : null;
  entry.jumpPromptIdentity = next.status === "secret" && next.jump ? jumpIdentityOf(next.jump) : null;
  entry.connection = next;
  announceState();
}
function connect(id, typed, challenge = null) {
  const entry = entryOf(id);
  const currentPrompt = entry.connection.status === "secret" ? entry.connection : null;
  if (challenge !== null && (!currentPrompt || currentPrompt.challenge !== challenge)) {
    throw new ServiceError("STALE", "This sign-in question has changed. Try again.");
  }
  if (challenge === null && typed !== null && currentPrompt) {
    throw new ServiceError("STALE", "This sign-in question has changed. Try again.");
  }
  if (entry.attempt !== null)
    return;
  const server = findServer(id);
  const prompt = currentPrompt;
  if (typed !== null) {
    if (prompt?.jump) {
      const jump = readServers().find((candidate) => candidate.id === prompt.jump?.id) ?? null;
      const promptIdentity = entry.jumpPromptIdentity ?? jumpIdentityOf(prompt.jump);
      if (!jump || jumpIdentityOf(jump) !== promptIdentity) {
        entry.jumpTyped = null;
        entry.jumpTypedIdentity = null;
        startAttempt(id);
        return;
      }
      entry.jumpTyped = typed;
      entry.jumpTypedIdentity = jumpIdentityOf(jump);
    } else if (server.auth !== "agent") {
      entry.typed = typed;
      entry.typedRevision = server.secretRevision;
    }
  } else if (challenge === null && prompt === null && entry.connection.status !== "trust") {
    entry.typed = null;
    entry.typedRevision = null;
    entry.jumpTyped = null;
    entry.jumpTypedIdentity = null;
  }
  startAttempt(id);
}
function startAttempt(id) {
  const server = findServer(id);
  const entry = entryOf(id);
  if (entry.attempt !== null)
    return;
  const attempt = Symbol();
  entry.attempt = attempt;
  entry.client = null;
  entry.agent = null;
  entry.jumpClient = null;
  entry.jumpChannel = null;
  entry.jumpAgent = null;
  entry.closing = new AbortController;
  entry.shell = null;
  entry.challenge = null;
  entry.jumpPromptIdentity = null;
  entry.connection = { status: "connecting" };
  announceState();
  const isCurrent = () => entry.attempt === attempt;
  const stop = (connection) => {
    if (!isCurrent())
      return;
    settle2(entry, connection);
  };
  const fail = (title, message) => stop({ status: "failed", title, message });
  const failPair = ([title, message]) => fail(title, message);
  const clearTimer = () => {
    if (entry.networkTimer) {
      clearTimeout(entry.networkTimer);
      entry.networkTimer = null;
    }
  };
  let phase = "target";
  let jumpSnapshot = null;
  const onTargetRefused = (reason) => {
    if (!isCurrent())
      return;
    if (reason === "not allowed")
      fail("Could not sign in", `${server.host} does not allow signing in with a password. Choose Private key in Edit server.`);
    else if (reason === "more asked")
      fail("This sign-in is not supported yet", secondStepMessage(server.host, server.auth));
    else if (server.auth === "password")
      stop({ status: "secret", isWrong: true });
    else if (server.auth === "key")
      fail("Could not sign in", `${server.host} refused the key ${server.keyPath} for the user ${server.user}.`);
    else
      fail("Could not sign in", agentRefusedMessage(server.host, server.user));
  };
  const onJumpRefused = (reason) => {
    if (!isCurrent() || !jumpSnapshot)
      return;
    const jump = jumpSnapshot;
    if (reason === "not allowed")
      failPair(jumpNotAllowed(jump));
    else if (reason === "more asked")
      failPair(jumpSecondStep(jump));
    else if (jump.auth === "password")
      stop({ status: "secret", isWrong: true, jump: jumpInfoOf(jump) });
    else if (jump.auth === "key")
      failPair(jumpKeyRefused(jump));
    else
      failPair(jumpAgentRefused(jump));
  };
  const jumpGone = (error, isMismatch = false) => {
    if (!isCurrent() || !jumpSnapshot)
      return;
    if (entry.connection.status === "connected") {
      stop({ status: "ended", reason: "lost", at: Date.now() });
      return;
    }
    if (isMismatch) {
      failPair(jumpChangedFingerprint(jumpSnapshot));
      return;
    }
    if (phase === "shell") {
      failPair(jumpClosedBeforeTerminal(jumpSnapshot));
      return;
    }
    if (error?.level === "agent") {
      failPair(jumpAgentFailure(jumpSnapshot));
      return;
    }
    if (error)
      failPair(jumpUnreachable(error, jumpSnapshot));
    else
      failPair(jumpClosed(jumpSnapshot));
  };
  const targetGone = (error) => {
    if (!isCurrent())
      return;
    if (entry.connection.status === "connected") {
      stop({ status: "ended", reason: "lost", at: Date.now() });
      return;
    }
    if (phase === "shell") {
      fail("Could not open a terminal", `${server.host} did not start a terminal for the user ${server.user}. ${messageOf(error ?? new Error("The server closed the connection."))}`);
      return;
    }
    failPair(explain(error ?? new Error("The server closed the connection."), server));
  };
  const failTimeout = () => {
    if (!isCurrent())
      return;
    if (phase === "shell") {
      fail("Could not open a terminal", `${server.host} did not start a terminal in time.`);
    } else if ((phase === "jump" || phase === "channel") && jumpSnapshot) {
      failPair(jumpTimedOut(jumpSnapshot));
    } else {
      fail("Could not reach the server", `${server.host} did not answer on port ${server.port}. Check the address, your network and any VPN.`);
    }
  };
  (async () => {
    let jump = null;
    let jumpCredential = null;
    let targetAuthHandler = null;
    for (;; ) {
      jump = null;
      jumpCredential = null;
      if (server.jumpId !== null) {
        for (;; ) {
          let read;
          try {
            read = await readJumpRecord(server.jumpId, {
              signal: entry.closing.signal,
              secretTimeoutMs: 3000,
              typedIdentity: entry.jumpTyped && entry.jumpTypedIdentity ? entry.jumpTypedIdentity : null
            });
          } catch (error) {
            if (!isCurrent())
              return;
            return fail("Could not use the jump host", `The jump host could not be read. ${messageOf(error)}`);
          }
          if (!isCurrent())
            return;
          const found = read.jump;
          if (!found)
            return failPair(jumpMissing());
          if (found.id === server.id || found.jumpId !== null)
            return failPair(jumpUnavailable(found));
          if (found.trust === null)
            return failPair(jumpNotTrusted(found));
          const usedAsJump = readServers().some((candidate) => candidate.id !== server.id && candidate.jumpId === server.id);
          if (usedAsJump)
            return fail("Could not use the jump host", "This server is used as a jump host, so it cannot use another jump host.");
          const latest = readServers().find((candidate) => candidate.id === server.jumpId) ?? null;
          if (!latest || jumpIdentityOf(latest) !== jumpIdentityOf(found))
            continue;
          jump = found;
          jumpSnapshot = found;
          const identity = jumpIdentityOf(found);
          if (entry.jumpTyped && entry.jumpTypedIdentity !== identity) {
            entry.jumpTyped = null;
            entry.jumpTypedIdentity = null;
          }
          if (found.auth === "password") {
            const password = entry.jumpTyped?.value ?? read.secret;
            if (password === null) {
              return stop({ status: "secret", isWrong: false, jump: jumpInfoOf(found) });
            }
            jumpCredential = { auth: "password", password };
          } else if (found.auth === "key") {
            const content = await readFile2(expandHome(found.keyPath)).catch(() => null);
            if (!isCurrent())
              return;
            if (!content)
              return failPair(jumpKeyMissing(found));
            let key;
            if (needsPassphrase(content)) {
              const passphrase = entry.jumpTyped?.value ?? read.secret;
              if (passphrase === null) {
                return stop({ status: "secret", isWrong: false, jump: jumpInfoOf(found) });
              }
              key = import_ssh23.utils.parseKey(content, passphrase);
              if (key instanceof Error || !key.isPrivateKey()) {
                return stop({ status: "secret", isWrong: true, jump: jumpInfoOf(found) });
              }
            } else {
              key = import_ssh23.utils.parseKey(content);
              if (key instanceof Error || !key.isPrivateKey())
                return failPair(jumpKeyUnusable(found));
            }
            jumpCredential = { auth: "key", key };
          } else {
            const socketPath = agentSocketPath();
            if (!socketPath)
              return failPair(jumpAgentUnavailable(found));
            const isReachable = await canReachAgent(socketPath);
            if (!isCurrent())
              return;
            if (!isReachable)
              return failPair(jumpAgentUnavailable(found));
            const agent = new CancellableAgent(socketPath);
            entry.jumpAgent = agent;
            jumpCredential = { auth: "agent", agent };
          }
          const stillCurrent = readServers().find((candidate) => candidate.id === server.jumpId) ?? null;
          if (!stillCurrent || jumpIdentityOf(stillCurrent) !== identity) {
            if (jumpCredential.auth === "agent") {
              entry.jumpAgent = null;
              jumpCredential.agent.close();
            }
            jump = null;
            jumpCredential = null;
            continue;
          }
          break;
        }
      }
      let targetAgent = null;
      if (server.auth === "agent") {
        const socketPath = agentSocketPath();
        if (!socketPath)
          return fail("Could not use the SSH agent", AGENT_UNAVAILABLE_MESSAGE);
        const isReachable = await canReachAgent(socketPath);
        if (!isCurrent())
          return;
        if (!isReachable)
          return fail("Could not use the SSH agent", AGENT_UNAVAILABLE_MESSAGE);
        const agent = new CancellableAgent(socketPath);
        entry.agent = agent;
        targetAgent = agent;
        targetAuthHandler = signInWithAgent(server.user, agent, onTargetRefused);
      } else {
        const getSecret = async () => entry.typed?.value ?? (server.hasSecret ? await readSecret(id) : null);
        if (server.auth === "password") {
          const password = await getSecret();
          if (!isCurrent())
            return;
          if (password === null)
            return stop({ status: "secret", isWrong: false });
          targetAuthHandler = signInWithPassword(server.user, password, onTargetRefused);
        } else {
          const content = await readFile2(expandHome(server.keyPath)).catch(() => null);
          if (!isCurrent())
            return;
          if (!content)
            return fail("Could not read the key", `There is no readable key at ${server.keyPath}. Choose another one in Edit server.`);
          const passphrase = needsPassphrase(content) ? await getSecret() : undefined;
          if (!isCurrent())
            return;
          if (passphrase === null)
            return stop({ status: "secret", isWrong: false });
          const key = import_ssh23.utils.parseKey(content, passphrase);
          if (key instanceof Error && passphrase !== undefined)
            return stop({ status: "secret", isWrong: true });
          if (key instanceof Error || !key.isPrivateKey())
            return fail("Could not read the key", `${server.keyPath} cannot be used. Choose a private key in Edit server.`);
          targetAuthHandler = signInWithKey(server.user, key, onTargetRefused);
        }
      }
      if (!isCurrent())
        return;
      if (server.jumpId !== null) {
        const latest = readServers().find((candidate) => candidate.id === server.jumpId) ?? null;
        if (!latest || !jump || jumpIdentityOf(latest) !== jumpIdentityOf(jump)) {
          if (jumpCredential?.auth === "agent") {
            entry.jumpAgent = null;
            jumpCredential.agent.close();
          }
          if (targetAgent) {
            entry.agent = null;
            targetAgent.close();
          }
          continue;
        }
      }
      break;
    }
    if (!targetAuthHandler)
      return;
    const resolvedTargetAuthHandler = targetAuthHandler;
    const deadline = Date.now() + NETWORK_TIMEOUT;
    const remaining = () => Math.max(1, deadline - Date.now());
    entry.networkTimer = setTimeout(failTimeout, NETWORK_TIMEOUT);
    const attachTarget = (client, channel) => {
      entry.client = client;
      client.on("error", (error) => targetGone(error));
      client.on("close", () => targetGone());
      client.on("ready", async () => {
        if (!isCurrent() || entry.client !== client)
          return;
        client.setNoDelay(true);
        phase = "shell";
        try {
          const shell = await openShell(client, server.folder, (changed) => announceOutput(id, endOf(changed)), entry.closing.signal);
          if (!isCurrent())
            return;
          let hasExited = false;
          shell.channel.on("exit", () => {
            hasExited = true;
          });
          shell.channel.on("close", () => {
            if (!isCurrent())
              return;
            stop({ status: "ended", reason: hasExited ? "exit" : "lost", at: Date.now() });
          });
          entry.shell = shell;
          clearTimer();
          const savedTyped = entry.typed;
          const savedRevision = entry.typedRevision;
          entry.typed = null;
          entry.typedRevision = null;
          entry.jumpTyped = null;
          entry.jumpTypedIdentity = null;
          entry.connection = { status: "connected" };
          announceState();
          if (savedTyped && savedRevision !== null)
            await keepTyped(server, savedTyped, savedRevision).catch(() => warn(NOT_SAVED));
        } catch (error) {
          if (!isCurrent())
            return;
          fail("Could not open a terminal", `${server.host} did not start a terminal for the user ${server.user}. ${messageOf(error)}`);
        }
      });
      const options = {
        host: server.host,
        port: server.port,
        username: server.user,
        authHandler: resolvedTargetAuthHandler,
        readyTimeout: remaining(),
        keepaliveInterval: 15000,
        keepaliveCountMax: 3,
        algorithms: { serverHostKey: hostKeyOrder(server.trust?.type) },
        hostVerifier: (key) => {
          const fingerprint = `SHA256:${createHash("sha256").update(key).digest("base64").replace(/=+$/, "")}`;
          if (server.trust?.fingerprint === fingerprint)
            return true;
          if (isCurrent()) {
            entry.keyType = key.subarray(4, 4 + key.readUInt32BE(0)).toString("latin1");
            stop({ status: "trust", fingerprint, trusted: server.trust && { fingerprint: server.trust.fingerprint, at: server.trust.at } });
          }
          return false;
        },
        ...channel ? { sock: channel } : {}
      };
      client.connect(options);
    };
    if (jump && jumpCredential) {
      const jumpClient = new import_ssh23.Client;
      entry.jumpClient = jumpClient;
      phase = "jump";
      let isJumpMismatch = false;
      const jumpHandler = jumpCredential.auth === "password" ? signInWithPassword(jump.user, jumpCredential.password, onJumpRefused) : jumpCredential.auth === "key" ? signInWithKey(jump.user, jumpCredential.key, onJumpRefused) : signInWithAgent(jump.user, jumpCredential.agent, onJumpRefused);
      jumpClient.on("error", (error) => jumpGone(error, isJumpMismatch));
      jumpClient.on("close", () => jumpGone(undefined, isJumpMismatch));
      jumpClient.on("ready", () => {
        if (!isCurrent() || entry.jumpClient !== jumpClient)
          return;
        jumpClient.setNoDelay(true);
        phase = "channel";
        jumpClient.forwardOut("127.0.0.1", 0, server.host, server.port, (error, channel) => {
          if (!isCurrent()) {
            channel?.close();
            return;
          }
          if (error) {
            jumpGone(error);
            return;
          }
          entry.jumpChannel = channel;
          channel.on("error", (channelError) => jumpGone(channelError));
          channel.on("close", () => jumpGone());
          phase = "target";
          const client = new import_ssh23.Client;
          attachTarget(client, channel);
        });
      });
      jumpClient.connect({
        host: jump.host,
        port: jump.port,
        username: jump.user,
        authHandler: jumpHandler,
        readyTimeout: remaining(),
        keepaliveInterval: 15000,
        keepaliveCountMax: 3,
        algorithms: { serverHostKey: hostKeyOrder(jump.trust?.type) },
        hostVerifier: (key) => {
          const fingerprint = `SHA256:${createHash("sha256").update(key).digest("base64").replace(/=+$/, "")}`;
          if (jump?.trust?.fingerprint === fingerprint)
            return true;
          isJumpMismatch = true;
          return false;
        }
      });
      return;
    }
    phase = "target";
    const client = new import_ssh23.Client;
    attachTarget(client);
  })().catch((error) => fail(...explain(error, server)));
}
async function keepTyped(server, typed, revision) {
  let warning = null;
  const release = await acquireServerChange();
  try {
    const now = readServers().find((candidate) => candidate.id === server.id);
    if (!now || !isSameTarget(now, server) || now.secretRevision !== revision)
      return;
    const { value, isSaved } = typed;
    let isDone = true;
    if (isSaved) {
      isDone = await storeSecret(now.id, now.name, value);
      if (!isDone) {
        warning = NOT_SAVED;
        await clearSecret(now.id);
      }
    } else if (now.hasSecret) {
      isDone = await clearSecret(now.id);
      if (!isDone)
        warning = NOT_DELETED;
    }
    const hasSecret = isSaved && isDone;
    await changeServers((servers) => servers.map((candidate) => candidate.id === now.id ? { ...candidate, hasSecret, secretRevision: now.secretRevision + 1 } : candidate));
    announceState();
  } finally {
    release();
  }
  if (warning)
    warn(warning);
}
function signInWithKey(username, key, onRefused) {
  let isOffered = false;
  return (_left, isPartial, next) => {
    if (isOffered)
      return onRefused(isPartial ? "more asked" : "wrong");
    isOffered = true;
    next({ type: "publickey", username, key });
  };
}
function signInWithAgent(username, agent, onRefused) {
  let isOffered = false;
  return (_left, isPartial, next) => {
    if (isOffered)
      return onRefused(isPartial ? "more asked" : "wrong");
    isOffered = true;
    next({ type: "agent", username, agent });
  };
}
function signInWithPassword(username, password, onRefused) {
  const methods = ["password", "keyboard-interactive"];
  let isAnswered = false;
  return (left, isPartial, next) => {
    const method = methods.shift();
    if (method === "password")
      return next({ type: "password", username, password });
    if (isPartial)
      return onRefused("more asked");
    if (!method || left.includes("password"))
      return onRefused("wrong");
    if (!left.includes("keyboard-interactive"))
      return onRefused("not allowed");
    next({
      type: "keyboard-interactive",
      username,
      prompt: (_name, _instructions, _language, questions, answer) => {
        const [question] = questions;
        if (!question)
          return answer([]);
        if (questions.length > 1 || question.echo || isAnswered || !/\bpassword:\s*$/i.test(question.prompt))
          return onRefused("more asked");
        isAnswered = true;
        answer([password]);
      }
    });
  };
}
var HOST_KEYS = ["ssh-ed25519", "ecdsa-sha2-nistp256", "ecdsa-sha2-nistp384", "ecdsa-sha2-nistp521", "rsa-sha2-512", "rsa-sha2-256", "ssh-rsa"];
function hostKeyOrder(trusted) {
  const isTrusted = (name) => name === trusted || trusted === "ssh-rsa" && name.startsWith("rsa-");
  return [...HOST_KEYS.filter(isTrusted), ...HOST_KEYS.filter((name) => !isTrusted(name))];
}
async function trust(id, fingerprint) {
  const entry = entryOf(id);
  const { connection, keyType } = entry;
  if (connection.status !== "trust" || connection.fingerprint !== fingerprint || !keyType) {
    throw new ServiceError("STALE", "This question is no longer open. Connect again.");
  }
  const release = tryServerChange();
  if (!release)
    throw new ServiceError("BUSY", "Another server change is in progress. Try again.");
  entry.connection = { status: "idle" };
  try {
    await changeServers((servers) => servers.map((server) => server.id === id ? { ...server, trust: { type: keyType, fingerprint, at: Date.now() } } : server));
  } finally {
    release();
  }
  startAttempt(id);
}
function disconnect(id) {
  const entry = entryOf(id);
  settle2(entry, { status: "idle" });
  entry.shell = null;
}
function forgetConnection(id) {
  disconnect(id);
  entries.delete(id);
}
function shellOf(id, shellId) {
  const { shell } = entryOf(id);
  if (shell?.id !== shellId)
    throw new ServiceError("STALE", "This terminal has ended.");
  return shell;
}
function openShellOf(id, shellId) {
  if (entryOf(id).connection.status !== "connected")
    throw new ServiceError("STALE", "This terminal has ended.");
  return shellOf(id, shellId);
}
function explain(error, { host, port, user, auth }) {
  if (error.level === "agent")
    return ["Could not use the SSH agent", agentSignMessage(host)];
  if (auth === "agent" && /^Too many authentication failures$/i.test(error.message))
    return ["Could not sign in", agentRefusedMessage(host, user)];
  if (error.code === "ENOTFOUND" || error.code === "EAI_AGAIN") {
    return ["Could not find the server", `No server is known as ${host}. Check the spelling and your network.`];
  }
  if (error.level === "client-timeout" || error.level === "client-socket") {
    return ["Could not reach the server", `${host} did not answer on port ${port}. Check the address, your network and any VPN.`];
  }
  return ["Could not connect", `${host} and this computer could not agree on a connection. ${error.message}`];
}

// src/service/files.ts
import { createHash as createHash2, randomBytes } from "node:crypto";
import { posix } from "node:path";
var DEADLINE = 15000;
var MAX_ENTRIES = 5000;
var MAX_FILE = 1048576;
var WRITE_CHUNK = 32768;
var MAX_STATS = 64;
var hashOf = (bytes) => createHash2("sha256").update(bytes).digest("hex");
var partName = () => `.remote-ssh-${randomBytes(8).toString("hex")}`;
var names = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
async function listFolder(request) {
  const server = findServer(request.id);
  const entry = entryOf(server.id);
  return listThrough(entry, () => entry.connection.status === "connected", server, request.path || server.folder, "This connection has ended.");
}
async function listThrough(holder, isOpen, target, asked, endedMessage) {
  const resolved = asked.replace(/^~(\/|$)/, "") || ".";
  return withSftpChannel(holder, isOpen, target, { verb: "list", noun: "folder", path: asked || "~" }, (sftp) => listSftp(sftp, resolved), endedMessage);
}
async function listSftp(sftp, target) {
  const path = await ask((done) => sftp.realpath(target, done));
  const found = (await ask((done) => sftp.readdir(path, done))).filter(({ filename }) => !["", ".", ".."].includes(filename) && !filename.includes("/"));
  const mayBeFolder = ({ attrs }) => Number(attrs.isDirectory() || attrs.isSymbolicLink());
  const shown = found.toSorted((one, other) => mayBeFolder(other) - mayBeFolder(one) || names.compare(one.filename, other.filename)).slice(0, MAX_ENTRIES);
  const entries = [];
  for (let start = 0;start < shown.length; start += MAX_STATS) {
    entries.push(...await Promise.all(shown.slice(start, start + MAX_STATS).map((entry) => toEntry(sftp, path, entry))));
  }
  const isFolder = ({ kind }) => Number(kind === "folder");
  entries.sort((one, other) => isFolder(other) - isFolder(one) || names.compare(one.name, other.name));
  return { path, entries, more: found.length - shown.length };
}
async function toEntry(sftp, folder, { filename, attrs }) {
  const isLink = attrs.isSymbolicLink();
  const target = isLink ? await ask((done) => sftp.stat(posix.join(folder, filename), done)).catch((error) => statusOf(error) === undefined ? Promise.reject(error) : null) : attrs;
  const kind = target?.isDirectory() ? "folder" : target?.isFile() ? "file" : "other";
  const { size, mtime } = target ?? attrs;
  return { name: filename, kind, isLink, size, modifiedAt: mtime * 1000 };
}
async function readRemoteFile({ id, path }) {
  return withSftp(findServer(id), { verb: "read", noun: "file", path }, async (sftp) => {
    const stats = await ask((done) => sftp.stat(path, done));
    if (!stats.isFile())
      throw new ServiceError("FAILED", `${path} is not a regular file, so it cannot be opened.`);
    const raw = await readWholeFile(sftp, path, stats.size);
    if ("largeSize" in raw)
      return { path, size: raw.largeSize, kind: "large" };
    const { bytes } = raw;
    const text = bytes.subarray(0, 8000).includes(0) ? null : decode2(bytes);
    if (text === null)
      return { path, size: bytes.length, kind: "binary" };
    return { path, size: bytes.length, kind: "text", text, version: hashOf(bytes), lineEnding: lineEndingOf(text), hasBom: hasBomOf(bytes) };
  });
}
async function readWholeFile(sftp, path, namedSize) {
  if (namedSize > MAX_FILE)
    return { largeSize: namedSize };
  const handle = await ask((done) => sftp.open(path, "r", done));
  const buffer = Buffer.allocUnsafe(MAX_FILE + 1);
  let length = 0;
  try {
    while (length < buffer.length) {
      const count = await ask((done) => sftp.read(handle, buffer, length, buffer.length - length, length, done));
      if (!count)
        break;
      length += count;
    }
  } finally {
    sftp.close(handle, () => {});
  }
  return length > MAX_FILE ? { largeSize: length } : { bytes: buffer.subarray(0, length) };
}
var hasBomOf = (bytes) => bytes.length >= 3 && bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191;
function lineEndingOf(text) {
  const withoutCrlf = text.replaceAll(`\r
`, "");
  const crlf = (text.length - withoutCrlf.length) / 2;
  const cr = withoutCrlf.match(/\r/g)?.length ?? 0;
  const lf = withoutCrlf.match(/\n/g)?.length ?? 0;
  if ([crlf, cr, lf].filter((count) => count > 0).length > 1)
    return "mixed";
  if (crlf > 0)
    return "crlf";
  if (cr > 0)
    return "cr";
  if (lf > 0)
    return "lf";
  return "none";
}
var isSaving = false;
var isSavingFile = () => isSaving;
async function resolveRegular(sftp, path, notFound, notRegular) {
  const entry = await lookUp(sftp, "lstat", path);
  if (!entry)
    throw new ServiceError("NOT_FOUND", notFound);
  let target = path;
  let stats = entry;
  if (entry.isSymbolicLink()) {
    target = await ask((done) => sftp.realpath(path, done)).catch((error) => {
      if (statusOf(error) === 2)
        throw new ServiceError("NOT_FOUND", notFound);
      throw error;
    });
    const found = await lookUp(sftp, "stat", target);
    if (!found)
      throw new ServiceError("NOT_FOUND", notFound);
    stats = found;
  }
  if (!stats.isFile())
    throw new ServiceError("FAILED", notRegular);
  return { target, stats };
}
async function saveRemoteFile({ id, path, version, lineEnding, bom, overwrite }, body) {
  if (isSaving)
    throw new ServiceError("BUSY", "Wait until the other save ends.");
  const name = posix.basename(path);
  requireExact(path);
  if (body.length > MAX_FILE)
    throw new ServiceError("FAILED", `${name} is larger than 1 MB, so it cannot be saved here.`);
  let incoming;
  try {
    incoming = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(body);
  } catch {
    throw new ServiceError("BAD_REQUEST", "The text is not valid UTF-8.");
  }
  const normalized = incoming.replaceAll(`\r
`, `
`).replaceAll("\r", `
`);
  const isOverwrite = overwrite === "1";
  isSaving = true;
  try {
    return await withSftp(findServer(id), { verb: "write", noun: "file", path }, async (sftp) => {
      const missing = `${name} is no longer on the server.`;
      const notRegular = `${name} is not a regular file, so it cannot be saved here.`;
      const first = await resolveRegular(sftp, path, missing, notRegular);
      let savedEnding;
      let savedBom;
      if (isOverwrite) {
        savedEnding = lineEnding;
        savedBom = bom === "1";
      } else {
        const current = await readWholeFile(sftp, first.target, first.stats.size);
        if ("largeSize" in current)
          throw new ServiceError("CONFLICT", `${name} changed on the server since you opened it.`);
        if (hashOf(current.bytes) !== version)
          throw new ServiceError("CONFLICT", `${name} changed on the server since you opened it.`);
        const decoded = decode2(current.bytes);
        if (decoded === null)
          throw new ServiceError("FAILED", `${name} is not UTF-8 text, so it cannot be saved here.`);
        const ending = lineEndingOf(decoded);
        if (ending === "mixed" || ending === "cr")
          throw new ServiceError("FAILED", `${name} has line endings that cannot be preserved here.`);
        savedEnding = ending;
        savedBom = hasBomOf(current.bytes);
      }
      const eol = savedEnding === "crlf" ? `\r
` : `
`;
      const output = Buffer.from(`${savedBom ? "\uFEFF" : ""}${normalized.replaceAll(`
`, eol)}`, "utf8");
      if (output.length > MAX_FILE)
        throw new ServiceError("FAILED", `${name} is larger than 1 MB, so it cannot be saved here.`);
      const mode = first.stats.mode & 4095;
      const part = posix.join(posix.dirname(first.target), partName());
      let isCreated = false;
      let isPlaced = false;
      try {
        const handle = await ask((done) => sftp.open(part, "wx", mode, done));
        isCreated = true;
        try {
          for (let offset = 0;offset < output.length; offset += WRITE_CHUNK) {
            const length = Math.min(WRITE_CHUNK, output.length - offset);
            await ask((done) => sftp.write(handle, output, offset, length, offset, (error) => done(error, undefined)));
          }
        } finally {
          sftp.close(handle, () => {});
        }
        await ask((done) => sftp.chmod(part, mode, (error) => done(error, undefined)));
        if (!isOverwrite) {
          const changed = `${name} changed on the server while it was being saved.`;
          const last = await resolveRegular(sftp, path, changed, changed);
          if (last.target !== first.target)
            throw new ServiceError("CONFLICT", changed);
          const again = await readWholeFile(sftp, last.target, last.stats.size);
          if ("largeSize" in again || hashOf(again.bytes) !== version)
            throw new ServiceError("CONFLICT", changed);
        }
        await ask((done) => sftp.ext_openssh_rename(part, first.target, (error) => done(error, undefined))).catch((error) => {
          if (!messageOf(error).includes("does not support this extended request"))
            throw error;
          throw new ServiceError("FAILED", "This server cannot replace a file in one step, so the file was not saved.");
        });
        isPlaced = true;
      } catch (error) {
        if (isCreated && !isPlaced)
          await ask((done) => sftp.unlink(part, (error) => done(error, undefined))).catch(() => {});
        throw error;
      }
      return { version: hashOf(output), size: output.length };
    });
  } finally {
    isSaving = false;
  }
}
function decode2(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
function requireExact(...paths) {
  if (paths.some((path) => path.includes("�")))
    throw new ServiceError("FAILED", "This name is not valid UTF-8, so it cannot be changed from here. Use the terminal.");
}
async function isSameFolder(sftp, folder) {
  return await ask((done) => sftp.realpath(folder, done)) === folder;
}
var lookUp = (sftp, how, path) => ask((done) => sftp[how](path, done)).catch((error) => statusOf(error) === 2 ? null : Promise.reject(error));
async function requireSameFolder(sftp, folder) {
  if (!await isSameFolder(sftp, folder))
    throw new ServiceError("FAILED", `${folder} changed meanwhile. Refresh the list and try again.`);
}
async function requireFree(sftp, path) {
  if (await lookUp(sftp, "lstat", path))
    throw new ServiceError("EXISTS", `${posix.basename(path)} already exists here. Choose another name.`);
}
async function renameItem({ id, folder, name, newName }) {
  if (newName === name)
    return;
  requireExact(folder, name);
  const from = posix.join(folder, name);
  const to = posix.join(folder, newName);
  await withSftp(findServer(id), { verb: "rename", noun: "file or folder", path: from }, async (sftp) => {
    await requireSameFolder(sftp, folder);
    await requireFree(sftp, to);
    await ask((done) => sftp.rename(from, to, (error) => done(error, undefined))).catch(async (error) => {
      if (statusOf(error) === 4)
        await requireFree(sftp, to);
      throw error;
    });
  });
}
async function createFolder({ id, folder, name }) {
  requireExact(folder);
  const path = posix.join(folder, name);
  await withSftp(findServer(id), { verb: "add a folder in", noun: "folder", path: folder }, async (sftp) => {
    await requireSameFolder(sftp, folder);
    await ask((done) => sftp.mkdir(path, (error) => done(error, undefined))).catch(async (error) => {
      if (statusOf(error) === 4)
        await requireFree(sftp, path);
      throw error;
    });
  });
}
async function createFile({ id, folder, name }) {
  requireExact(folder);
  const path = posix.join(folder, name);
  await withSftp(findServer(id), { verb: "add a file in", noun: "folder", path: folder }, async (sftp) => {
    await requireSameFolder(sftp, folder);
    const handle = await ask((done) => sftp.open(path, "wx", done)).catch(async (error) => {
      if (statusOf(error) === 4)
        await requireFree(sftp, path);
      throw error;
    });
    sftp.close(handle, () => {});
  });
}
function ask(start) {
  return new Promise((resolve, reject) => start((error, value) => error ? reject(error) : resolve(value)));
}
async function withSftp(server, task, run) {
  const entry = entryOf(server.id);
  return withSftpChannel(entry, () => entry.connection.status === "connected", server, task, run, "This connection has ended.");
}
async function withSftpChannel(holder, isOpen, target, task, run, endedMessage) {
  const { client } = holder;
  const ended = () => new ServiceError("STALE", endedMessage);
  if (!client || !isOpen())
    throw ended();
  const channel = holder.sftp ?? openChannel(holder, client);
  let timer;
  const late = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      if (holder.sftp === channel)
        holder.sftp = null;
      channel.then((sftp) => sftp.end(), () => {});
      reject(new ServiceError("TIMEOUT", `${target.host} did not answer in time.${task.verb === "list" ? " The folder may be too large to show." : ""}`));
    }, DEADLINE);
  });
  try {
    return await Promise.race([channel.then(run), late]);
  } catch (error) {
    if (holder.client !== client)
      throw ended();
    throw explain2(error, target, task);
  } finally {
    clearTimeout(timer);
  }
}
var openSftp = (client) => new Promise((resolve, reject) => client.sftp((error, sftp) => {
  if (error)
    return reject(error);
  sftp.on("error", () => {});
  resolve(sftp);
}));
function openChannel(holder, client) {
  const channel = openSftp(client);
  const forget = () => {
    if (holder.sftp === channel)
      holder.sftp = null;
  };
  channel.then((sftp) => sftp.on("close", forget), forget);
  holder.sftp = channel;
  return channel;
}
var statusOf = (error) => error instanceof Error && "code" in error && typeof error.code === "number" ? error.code : undefined;
function explain2(error, { user, host }, { verb, noun, path }) {
  if (error instanceof ServiceError)
    return error;
  const status = statusOf(error);
  if (status === 2)
    return new ServiceError("NOT_FOUND", `There is no ${noun} at ${path}.`);
  if (status === 3) {
    if (verb === "write")
      return new ServiceError("DENIED", `The user ${user} is not allowed to save ${path}.`);
    return new ServiceError("DENIED", `The user ${user} is not allowed to ${verb === "list" || verb === "read" ? "read it" : "change this folder"}.`);
  }
  if (status !== undefined)
    return new ServiceError("FAILED", `Could not ${verb} ${path}. ${messageOf(error)}`);
  if (messageOf(error).includes("subsystem"))
    return new ServiceError("FAILED", `${host} does not offer access to files (SFTP).`);
  return new ServiceError("FAILED", `The file connection to ${host} was closed. Try again.`);
}

// src/service/local.ts
import { mkdir, readdir as readdir2, rm, stat, writeFile as writeFile2 } from "node:fs/promises";
import { homedir as homedir2 } from "node:os";
import { join as join4 } from "node:path";
var MAX_LOG = 32 * 1024 * 1024;
var names2 = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
var isFolder = (path) => stat(path).then((stats) => stats.isDirectory(), () => false);
function inTime(folder, work, limit = 4000) {
  const late = new Promise((_resolve, reject) => setTimeout(reject, limit, new ServiceError("TIMEOUT", `${folder} on this computer does not answer.`)).unref());
  return Promise.race([work, late]);
}
async function downloadsFolder() {
  const home = homedir2();
  const chosen = await runCommand("xdg-user-dir", ["DOWNLOAD"], { timeout: 3000 }).then((output) => output.trim(), () => "");
  if (chosen && chosen !== home && await answersAsFolder(chosen))
    return chosen;
  const usual = join4(home, "Downloads");
  return await answersAsFolder(usual) ? usual : home;
}
var answersAsFolder = (path) => inTime(path, isFolder(path), 2000).catch(() => false);
async function addFolder({ folder, name }) {
  await inTime(folder, mkdir(join4(folder, name)).catch((error) => {
    if (error.code === "EEXIST")
      throw new ServiceError("EXISTS", `${name} already exists here. Choose another name.`);
    if (error.code === "ENOENT")
      throw new ServiceError("FAILED", `There is no folder at ${folder}.`);
    if (error.code === "EACCES" || error.code === "EPERM" || error.code === "EROFS")
      throw new ServiceError("FAILED", `You are not allowed to create a folder in ${folder}.`);
    throw new ServiceError("FAILED", `Could not create ${name} in ${folder}. ${messageOf(error)}`);
  }));
}
var slug = (name) => name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "server";
function stamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}
async function saveTerminalLog(server, bytes) {
  if (bytes.length > MAX_LOG)
    throw new ServiceError("FAILED", "The terminal output is larger than 32 MB, so it was not saved.");
  const folder = await downloadsFolder();
  const base = `remote-ssh-${slug(server)}-${stamp(new Date)}`;
  const codeOf = (error) => error instanceof Error && "code" in error ? error.code : undefined;
  for (let attempt = 0;attempt < 100; attempt += 1) {
    const name = attempt === 0 ? `${base}.log` : `${base}-${attempt + 1}.log`;
    const path = join4(folder, name);
    try {
      await inTime(path, writeFile2(path, bytes, { flag: "wx", mode: 384 }));
      return { folder: folder === homedir2() ? "~" : shortenHome(folder), name };
    } catch (error) {
      const code = codeOf(error);
      if (code === "EEXIST")
        continue;
      await rm(path, { force: true }).catch(() => {});
      if (code === "ENOSPC" || code === "EDQUOT")
        throw new ServiceError("FAILED", "The disk of this computer is full, so the log was not saved.");
      if (code === "EACCES" || code === "EPERM" || code === "EROFS")
        throw new ServiceError("FAILED", `You are not allowed to save in ${shortenHome(folder)}.`);
      if (error instanceof ServiceError)
        throw error;
      throw new ServiceError("FAILED", `Could not save ${name} in ${shortenHome(folder)}. ${messageOf(error)}`);
    }
  }
  throw new ServiceError("FAILED", `Could not find a free name for the log in ${shortenHome(folder)}.`);
}
async function listLocal(asked) {
  const downloads = await downloadsFolder();
  const last = readLastFolder();
  const folder = asked ?? (last && await answersAsFolder(last) ? last : downloads);
  const entries = await inTime(folder, readdir2(folder, { withFileTypes: true }).catch((error) => {
    throw new ServiceError("FAILED", error.code === "EACCES" ? `You are not allowed to open ${folder}.` : `There is no folder at ${folder}.`);
  }));
  const folders = await Promise.all(entries.filter((entry) => !entry.name.startsWith(".")).map(async (entry) => {
    const path = join4(folder, entry.name);
    const isShown = entry.isDirectory() || entry.isSymbolicLink() && await answersAsFolder(path);
    return isShown ? entry.name : null;
  }));
  return { folder, folders: folders.filter((name) => name !== null).toSorted(names2.compare), downloads, home: homedir2() };
}

// src/service/probe.ts
var import_ssh24 = __toESM(require_lib2(), 1);
import { createHash as createHash3 } from "node:crypto";
import { readFile as readFile3 } from "node:fs/promises";
var CONNECT_TIMEOUT = 8000;
var SECRET_TIMEOUT = 3000;
var IDLE_TIMEOUT = 10 * 60000;
var probes = new Map;
var runs = new Map;
var runStates = new Map;
var probeLookups = new Map;
var hash = (...parts) => createHash3("sha256").update(parts.join("\x00")).digest("hex");
function touch(probe) {
  if (probe.timer)
    clearTimeout(probe.timer);
  probe.timer = setTimeout(() => {
    if (probes.get(probe.probe) !== probe)
      return;
    stopClient(probe);
    probe.target = null;
    probe.targetKey = null;
    probe.credentialKey = null;
    probe.timer = null;
  }, IDLE_TIMEOUT);
  probe.timer.unref();
}
function stopClient(probe) {
  const { client, sftp, agent, jumpClient, jumpChannel, jumpAgent } = probe;
  probe.attempt = null;
  probe.client = null;
  probe.agent = null;
  probe.jumpClient = null;
  probe.jumpChannel = null;
  probe.jumpAgent = null;
  probe.isConnected = false;
  probe.sftp = null;
  sftp?.then((channel) => channel.end(), () => {});
  client?.end();
  agent?.close();
  jumpChannel?.close();
  jumpClient?.end();
  jumpAgent?.close();
}
async function closeProbe(id, keepTrust = false) {
  const run = runs.get(id);
  const state = run ? runStates.get(run) : undefined;
  runs.delete(id);
  state?.controller.abort();
  const lookups = probeLookups.get(id);
  const pendingLookups = lookups ? [...lookups] : [];
  const probe = probes.get(id);
  if (probe) {
    if (probe.timer)
      clearTimeout(probe.timer);
    probe.timer = null;
    stopClient(probe);
    if (keepTrust) {
      probe.target = null;
      probe.targetKey = null;
      probe.credentialKey = null;
      probe.pending = null;
    } else {
      probes.delete(id);
    }
  }
  await Promise.all(pendingLookups);
}
function missingSecret(auth) {
  const message = auth === "password" ? "Type the password to test." : "Type the passphrase to test.";
  return new ServiceError("BAD_FIELD", message, { secret: message });
}
async function secretValue(request, saved) {
  if (request.secret.kind === "typed")
    return request.secret.value;
  if (request.secret.kind === "none")
    return;
  if (!saved || !saved.hasSecret || !isSameTarget(saved, request))
    throw missingSecret(request.auth);
  const value = await readSecret(saved.id, SECRET_TIMEOUT);
  if (!value)
    throw missingSecret(request.auth);
  return value;
}
function trustFromProbe(id, host, port) {
  if (!id)
    return null;
  const probe = probes.get(id);
  if (!probe?.trust || probe.trust.host !== host || probe.trust.port !== port)
    return null;
  const { type, fingerprint, at } = probe.trust;
  return { type, fingerprint, at };
}
async function startProbe(request) {
  const run = Symbol();
  const previous = runs.get(request.probe);
  const state = { controller: new AbortController };
  runs.set(request.probe, run);
  runStates.set(run, state);
  if (previous)
    runStates.get(previous)?.controller.abort();
  try {
    return await startProbeRun(request, run, state);
  } catch (error) {
    if (runs.get(request.probe) === run)
      runs.delete(request.probe);
    throw error;
  } finally {
    runStates.delete(run);
  }
}
function closeExistingProbe(id) {
  const existing = probes.get(id);
  if (!existing)
    return;
  stopClient(existing);
  existing.target = null;
  existing.targetKey = null;
  existing.credentialKey = null;
}
async function startProbeRun(request, run, state) {
  const isCurrentRun = () => runs.get(request.probe) === run;
  if (request.auth === "key" && !await readKey(request.keyPath)) {
    throw new ServiceError("BAD_FIELD", "The key was not found.", { keyPath: "No private key here. Check the path or choose a key." });
  }
  const saved = readServers().find((server) => server.id === request.id);
  const target = { host: request.host, port: request.port, user: request.user, auth: request.auth, keyPath: request.keyPath, jumpId: request.jumpId };
  let targetCredentials;
  let targetCredentialKey;
  if (request.auth === "password") {
    const password = await secretValue(request, saved);
    if (!password)
      throw missingSecret("password");
    targetCredentials = { auth: "password", password };
    targetCredentialKey = hash("password", password);
  } else if (request.auth === "key") {
    const content = await readFile3(expandHome(request.keyPath)).catch(() => null);
    if (!content)
      throw new ServiceError("BAD_FIELD", "The key was not found.", { keyPath: "No private key here. Check the path or choose a key." });
    const isEncrypted = needsPassphrase(content);
    const passphrase = isEncrypted ? await secretValue(request, saved) : undefined;
    if (isEncrypted && !passphrase)
      throw missingSecret("key");
    const parsed = import_ssh24.utils.parseKey(content, passphrase);
    if (parsed instanceof Error || !parsed.isPrivateKey()) {
      const message = parsed instanceof Error && isEncrypted ? `The passphrase did not open ${request.keyPath}.` : `${request.keyPath} cannot be used. Choose a private key in Edit server.`;
      return { status: "failed", title: "Could not read the key", message };
    }
    targetCredentials = { auth: "key", key: parsed };
    targetCredentialKey = hash("key", content.toString("base64"), passphrase ?? "");
  } else {
    const socketPath = agentSocketPath();
    const isReachable = socketPath !== null && await canReachAgent(socketPath);
    if (!isCurrentRun())
      throw new ServiceError("STALE", "This test was cancelled. Test again.");
    if (socketPath === null || !isReachable) {
      closeExistingProbe(request.probe);
      return { status: "failed", title: "Could not use the SSH agent", message: AGENT_UNAVAILABLE_MESSAGE };
    }
    targetCredentials = { auth: "agent", agent: new CancellableAgent(socketPath) };
    targetCredentialKey = hash("agent", socketPath);
  }
  const closeTargetAgent = () => {
    if (targetCredentials.auth === "agent")
      targetCredentials.agent.close();
  };
  let jumpPlan = null;
  if (request.jumpId !== null) {
    for (;; ) {
      const budget = setTimeout(() => state.controller.abort(), SECRET_TIMEOUT);
      const { promise: lookupDone, resolve: releaseLookup } = Promise.withResolvers();
      let lookups = probeLookups.get(request.probe);
      if (!lookups) {
        lookups = new Set;
        probeLookups.set(request.probe, lookups);
      }
      lookups.add(lookupDone);
      let read = null;
      try {
        read = await readJumpRecord(request.jumpId, {
          signal: state.controller.signal,
          waitTimeoutMs: SECRET_TIMEOUT,
          secretTimeoutMs: SECRET_TIMEOUT,
          typedIdentity: request.jumpSecret.kind === "typed" ? request.jumpSecret.identity : null
        });
      } catch {
        if (!isCurrentRun()) {
          closeTargetAgent();
          throw new ServiceError("STALE", "This test was cancelled. Test again.");
        }
        const existing = readServers().find((server) => server.id === request.jumpId) ?? null;
        if (!existing) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "failed", ...titleMessage(jumpMissing()) };
        }
        if (existing.id === request.id || existing.jumpId !== null) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "failed", ...titleMessage(jumpUnavailable(existing)) };
        }
        if (existing.trust === null) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "failed", ...titleMessage(jumpNotTrusted(existing)) };
        }
        closeTargetAgent();
        closeExistingProbe(request.probe);
        if (existing.auth === "agent" || !existing.hasSecret) {
          return { status: "failed", title: "Could not use the jump host", message: "The jump host could not be read in time. Try again." };
        }
        return { status: "jump-secret", kind: existing.auth === "password" ? "password" : "passphrase", isWrong: false, identity: jumpIdentityOf(existing) };
      } finally {
        clearTimeout(budget);
        lookups.delete(lookupDone);
        if (lookups.size === 0)
          probeLookups.delete(request.probe);
        releaseLookup();
      }
      if (!isCurrentRun()) {
        closeTargetAgent();
        throw new ServiceError("STALE", "This test was cancelled. Test again.");
      }
      const found = read.jump;
      if (!found) {
        closeTargetAgent();
        closeExistingProbe(request.probe);
        return { status: "failed", ...titleMessage(jumpMissing()) };
      }
      if (found.id === request.id || found.jumpId !== null) {
        closeTargetAgent();
        closeExistingProbe(request.probe);
        return { status: "failed", ...titleMessage(jumpUnavailable(found)) };
      }
      if (found.trust === null) {
        closeTargetAgent();
        closeExistingProbe(request.probe);
        return { status: "failed", ...titleMessage(jumpNotTrusted(found)) };
      }
      const identity = jumpIdentityOf(found);
      const typed = request.jumpSecret.kind === "typed" && request.jumpSecret.identity === identity ? request.jumpSecret.value : null;
      const savedSecret = read.secret;
      let jumpAuth;
      if (found.auth === "password") {
        const password = typed ?? savedSecret;
        if (password === null) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "jump-secret", kind: "password", isWrong: false, identity };
        }
        jumpAuth = { auth: "password", password };
      } else if (found.auth === "key") {
        const content = await readFile3(expandHome(found.keyPath)).catch(() => null);
        if (!isCurrentRun()) {
          closeTargetAgent();
          throw new ServiceError("STALE", "This test was cancelled. Test again.");
        }
        if (!content) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "failed", ...titleMessage(jumpKeyMissing(found)) };
        }
        if (needsPassphrase(content)) {
          const passphrase = typed ?? savedSecret;
          if (passphrase === null) {
            closeTargetAgent();
            closeExistingProbe(request.probe);
            return { status: "jump-secret", kind: "passphrase", isWrong: false, identity };
          }
          const key = import_ssh24.utils.parseKey(content, passphrase);
          if (key instanceof Error || !key.isPrivateKey()) {
            closeTargetAgent();
            closeExistingProbe(request.probe);
            return { status: "jump-secret", kind: "passphrase", isWrong: true, identity };
          }
          jumpAuth = { auth: "key", key };
        } else {
          const key = import_ssh24.utils.parseKey(content);
          if (key instanceof Error || !key.isPrivateKey()) {
            closeTargetAgent();
            closeExistingProbe(request.probe);
            return { status: "failed", ...titleMessage(jumpKeyUnusable(found)) };
          }
          jumpAuth = { auth: "key", key };
        }
      } else {
        const socketPath = agentSocketPath();
        if (!socketPath) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "failed", ...titleMessage(jumpAgentUnavailable(found)) };
        }
        const isReachable = await canReachAgent(socketPath);
        if (!isCurrentRun()) {
          closeTargetAgent();
          throw new ServiceError("STALE", "This test was cancelled. Test again.");
        }
        if (!isReachable) {
          closeTargetAgent();
          closeExistingProbe(request.probe);
          return { status: "failed", ...titleMessage(jumpAgentUnavailable(found)) };
        }
        jumpAuth = { auth: "agent", agent: new CancellableAgent(socketPath) };
      }
      const latest = readServers().find((server) => server.id === request.jumpId) ?? null;
      if (!latest || jumpIdentityOf(latest) !== identity) {
        if (jumpAuth.auth === "agent")
          jumpAuth.agent.close();
        continue;
      }
      jumpPlan = { jump: found, identity, auth: jumpAuth };
      break;
    }
  }
  const closeUnusedAgents = () => {
    closeTargetAgent();
    if (jumpPlan?.auth.auth === "agent")
      jumpPlan.auth.agent.close();
  };
  if (!isCurrentRun()) {
    closeUnusedAgents();
    throw new ServiceError("STALE", "This test was cancelled. Test again.");
  }
  const probe = probes.get(request.probe) ?? { probe: request.probe, attempt: null, client: null, agent: null, jumpClient: null, jumpChannel: null, jumpAgent: null, sftp: null, isConnected: false, target: null, targetKey: null, credentialKey: null, trust: null, pending: null, timer: null };
  probes.set(request.probe, probe);
  touch(probe);
  if (probe.trust && (probe.trust.host !== target.host || probe.trust.port !== target.port))
    probe.trust = null;
  if (request.acceptFingerprint !== null) {
    const pending = probe.pending;
    if (!pending || pending.host !== target.host || pending.port !== target.port || pending.fingerprint !== request.acceptFingerprint) {
      closeUnusedAgents();
      throw new ServiceError("STALE", "This question is no longer open. Test again.");
    }
    probe.trust = { host: target.host, port: target.port, type: pending.type, fingerprint: pending.fingerprint, at: Date.now() };
    probe.pending = null;
  } else {
    probe.pending = null;
  }
  const targetKey = hash(JSON.stringify([target.host, target.port, target.user, target.auth, target.keyPath, request.jumpId]));
  const credentialKey = jumpPlan ? hash(targetCredentialKey, jumpPlan.identity, request.jumpSecret.kind === "typed" ? request.jumpSecret.value : "", request.jumpSecret.kind === "typed" ? request.jumpSecret.identity : "") : targetCredentialKey;
  if (request.jumpId === null && target.auth !== "agent" && probe.isConnected && probe.client && probe.target && isSameTarget(probe.target, target) && probe.targetKey === targetKey && probe.credentialKey === credentialKey) {
    return { status: "connected" };
  }
  stopClient(probe);
  if (jumpPlan) {
    probe.jumpAgent = jumpPlan.auth.auth === "agent" ? jumpPlan.auth.agent : null;
  }
  probe.target = target;
  probe.targetKey = targetKey;
  probe.credentialKey = credentialKey;
  if (targetCredentials.auth === "agent")
    probe.agent = targetCredentials.agent;
  const savedTrust = saved && saved.host === target.host && saved.port === target.port ? saved.trust : null;
  const trusted = probe.trust ?? (savedTrust ? { host: target.host, port: target.port, ...savedTrust } : null);
  return connectProbe(probe, target, trusted, targetCredentials, jumpPlan);
}
function titleMessage([title, message]) {
  return { title, message };
}
function connectProbe(probe, target, trusted, credentials, jumpPlan) {
  return new Promise((resolve) => {
    const attempt = Symbol();
    probe.attempt = attempt;
    probe.isConnected = false;
    let answered = false;
    let timer;
    let phase = jumpPlan ? "jump" : "target";
    const isCurrent = () => probe.attempt === attempt;
    const finish = (answer) => {
      if (answered)
        return;
      answered = true;
      if (timer)
        clearTimeout(timer);
      if (answer.status !== "connected" && isCurrent())
        stopClient(probe);
      resolve(answer);
    };
    const fail = (title, message) => finish({ status: "failed", title, message });
    const failPair = ([title, message]) => fail(title, message);
    const targetOnRefused = (reason) => {
      if (reason === "not allowed")
        fail("Could not sign in", `${target.host} does not allow signing in with a password. Choose Private key in Edit server.`);
      else if (reason === "more asked")
        fail("This sign-in is not supported yet", secondStepMessage(target.host, target.auth));
      else if (target.auth === "password")
        fail("Could not sign in", "The server did not accept this password.");
      else if (target.auth === "key")
        fail("Could not sign in", `${target.host} refused the key ${target.keyPath} for the user ${target.user}.`);
      else
        fail("Could not sign in", agentRefusedMessage(target.host, target.user));
    };
    const deadline = Date.now() + CONNECT_TIMEOUT;
    const remaining = () => Math.max(1, deadline - Date.now());
    timer = setTimeout(() => {
      if (jumpPlan && (phase === "jump" || phase === "channel"))
        failPair(jumpUnreachable(Object.assign(new Error("timeout"), { level: "client-timeout" }), jumpPlan.jump));
      else
        fail("Could not reach the server", `${target.host} did not answer on port ${target.port}. Check the address, your network and any VPN.`);
    }, CONNECT_TIMEOUT);
    const attachTarget = (channel) => {
      phase = "target";
      const client = new import_ssh24.Client;
      probe.client = client;
      client.on("error", (error) => {
        if (answered) {
          if (isCurrent())
            stopClient(probe);
          return;
        }
        failPair(explain(error, target));
      });
      client.on("close", () => {
        if (!answered) {
          failPair(explain(new Error("The server closed the connection."), target));
          return;
        }
        if (isCurrent())
          stopClient(probe);
      });
      client.on("ready", () => {
        if (answered || !isCurrent() || probe.client !== client)
          return;
        answered = true;
        if (timer)
          clearTimeout(timer);
        client.setNoDelay(true);
        probe.isConnected = true;
        probe.pending = null;
        resolve({ status: "connected" });
      });
      const authHandler = credentials.auth === "key" ? signInWithKey(target.user, credentials.key, targetOnRefused) : credentials.auth === "agent" ? signInWithAgent(target.user, credentials.agent, targetOnRefused) : signInWithPassword(target.user, credentials.password, targetOnRefused);
      client.connect({
        ...channel ? { sock: channel } : {},
        host: target.host,
        port: target.port,
        username: target.user,
        authHandler,
        readyTimeout: remaining(),
        keepaliveInterval: 15000,
        keepaliveCountMax: 3,
        algorithms: { serverHostKey: hostKeyOrder(trusted?.type) },
        hostVerifier: (key) => {
          const fingerprint = `SHA256:${createHash3("sha256").update(key).digest("base64").replace(/=+$/, "")}`;
          if (trusted?.fingerprint === fingerprint)
            return true;
          const type = key.subarray(4, 4 + key.readUInt32BE(0)).toString("latin1");
          probe.pending = { host: target.host, port: target.port, type, fingerprint };
          finish({ status: "trust", fingerprint, trusted: trusted ? { fingerprint: trusted.fingerprint, at: trusted.at } : null });
          return false;
        }
      });
    };
    if (jumpPlan) {
      const { jump, identity, auth } = jumpPlan;
      const jumpClient = new import_ssh24.Client;
      probe.jumpClient = jumpClient;
      let isMismatch = false;
      const jumpOnRefused = (reason) => {
        if (answered)
          return;
        if (reason === "not allowed")
          failPair(jumpNotAllowed(jump));
        else if (reason === "more asked")
          failPair(jumpSecondStep(jump));
        else if (auth.auth === "password")
          finish({ status: "jump-secret", kind: "password", isWrong: true, identity });
        else if (auth.auth === "key")
          failPair(jumpKeyRefused(jump));
        else
          failPair(jumpAgentRefused(jump));
      };
      jumpClient.on("error", (error) => {
        if (answered) {
          if (isCurrent())
            stopClient(probe);
          return;
        }
        if (isMismatch)
          failPair(jumpChangedFingerprint(jump));
        else if (error.level === "agent")
          failPair(jumpAgentFailure(jump));
        else
          failPair(jumpUnreachable(error, jump));
      });
      jumpClient.on("close", () => {
        if (!answered) {
          failPair(jumpClosed(jump));
          return;
        }
        if (isCurrent())
          stopClient(probe);
      });
      jumpClient.on("ready", () => {
        if (answered || !isCurrent() || probe.jumpClient !== jumpClient)
          return;
        jumpClient.setNoDelay(true);
        phase = "channel";
        jumpClient.forwardOut("127.0.0.1", 0, target.host, target.port, (error, channel) => {
          if (!isCurrent()) {
            channel?.close();
            return;
          }
          if (error) {
            failPair(jumpUnreachable(error, jump));
            return;
          }
          probe.jumpChannel = channel;
          channel.on("error", (channelError) => {
            if (!answered)
              failPair(jumpUnreachable(channelError, jump));
            else if (isCurrent())
              stopClient(probe);
          });
          channel.on("close", () => {
            if (!answered)
              failPair(jumpClosed(jump));
            else if (isCurrent())
              stopClient(probe);
          });
          attachTarget(channel);
        });
      });
      const jumpHandler = auth.auth === "key" ? signInWithKey(jump.user, auth.key, jumpOnRefused) : auth.auth === "agent" ? signInWithAgent(jump.user, auth.agent, jumpOnRefused) : signInWithPassword(jump.user, auth.password, jumpOnRefused);
      jumpClient.connect({
        host: jump.host,
        port: jump.port,
        username: jump.user,
        authHandler: jumpHandler,
        readyTimeout: remaining(),
        keepaliveInterval: 15000,
        keepaliveCountMax: 3,
        algorithms: { serverHostKey: hostKeyOrder(jump.trust?.type) },
        hostVerifier: (key) => {
          const fingerprint = `SHA256:${createHash3("sha256").update(key).digest("base64").replace(/=+$/, "")}`;
          if (jump.trust?.fingerprint === fingerprint)
            return true;
          isMismatch = true;
          return false;
        }
      });
      return;
    }
    attachTarget();
  });
}
async function listProbe(request) {
  const probe = probes.get(request.probe);
  if (!probe || !probe.isConnected || !probe.client || !probe.target)
    throw new ServiceError("STALE", "This test connection has ended. Test again.");
  touch(probe);
  const { host, user } = probe.target;
  return listThrough(probe, () => probe.isConnected, { host, user }, request.path || "~", "This test connection has ended. Test again.");
}

// src/service/project.ts
import { realpath } from "node:fs/promises";
var projects = new Map;
var CHAT_FOLDER = /\/chats\/\d{4}-\d\d-\d\d\/session-[^/]+$/;
async function find(directory) {
  if (CHAT_FOLDER.test(directory))
    return null;
  try {
    return (await runCommand("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: directory, timeout: 3000 })).trim();
  } catch {
    return realpath(directory).catch(() => directory);
  }
}
function projectOf(directory) {
  const known = projects.get(directory) ?? find(directory);
  projects.set(directory, known);
  return known;
}

// src/service/transfers.ts
import { randomBytes as randomBytes2 } from "node:crypto";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { appendFile, link, lstat, open as open2, rename as rename2, rm as rm2, stat as stat2 } from "node:fs/promises";
import { join as join5, posix as posix3 } from "node:path";

// src/service/delete.ts
import { posix as posix2 } from "node:path";
var REQUESTS = 64;
var kindOf = (found) => found.isSymbolicLink() ? "link" : found.isDirectory() ? "folder" : found.isFile() ? "file" : "other";
async function deleteItem({ folder, name, kind }, { sftp, signal, unlessStopped, moved }, onDeleted) {
  const step = async (start) => {
    signal.throwIfAborted();
    const value = await unlessStopped(start());
    moved();
    return value;
  };
  let kept = null;
  const keep = (error) => {
    if (!(error instanceof Error) || statusOf(error) === undefined)
      throw error;
    moved();
    if (statusOf(error) !== 2)
      kept ??= error;
  };
  const remove = (how, path) => step(() => ask((done) => sftp[how](path, (error) => done(error, undefined)))).then(onDeleted, keep);
  const isStillThere = async (path) => {
    const found = await step(() => lookUp(sftp, "lstat", path));
    if (!found)
      return false;
    if (found.isDirectory() && await step(() => isSameFolder(sftp, path)))
      return true;
    throw new ServiceError("FAILED", `${path} changed while it was deleted, so deleting stopped. Some items may remain.`);
  };
  const emptyOfFiles = async (path) => {
    const folders = [];
    const handle = await step(() => ask((done) => sftp.opendir(path, done)));
    try {
      for (;; ) {
        const batch = await step(() => ask((done) => sftp.readdir(handle, done))).catch((error) => statusOf(error) === 1 ? null : Promise.reject(error));
        if (!batch || !await isStillThere(path))
          return folders;
        const entries = batch.filter(({ filename }) => !["", ".", ".."].includes(filename) && !filename.includes("/"));
        for (let start = 0;start < entries.length; start += REQUESTS) {
          await Promise.all(entries.slice(start, start + REQUESTS).map(({ filename, attrs }) => {
            const child = posix2.join(path, filename);
            if (!attrs.isDirectory())
              return remove("unlink", child);
            folders.push(child);
          }));
        }
      }
    } finally {
      sftp.close(handle, () => {});
    }
  };
  const removeFolder = async (path) => {
    const folders = await emptyOfFiles(path).catch((error) => {
      keep(error);
      return [];
    });
    for (const child of folders)
      await removeFolder(child);
    if (await isStillThere(path))
      await remove("rmdir", path);
  };
  if (!await step(() => isSameFolder(sftp, folder)))
    throw new ServiceError("FAILED", `${folder} changed meanwhile, so nothing was deleted.`);
  const path = posix2.join(folder, name);
  const found = await step(() => lookUp(sftp, "lstat", path));
  if (!found)
    return null;
  if (kindOf(found) !== kind)
    throw new ServiceError("FAILED", `${name} changed since you chose it, so it was not deleted.`);
  if (kind === "folder")
    await removeFolder(path);
  else
    await remove("unlink", path);
  return kept;
}

// src/service/transfers.ts
var HAND_OVER_IDLE = 60000;
var STALLED = 60000;
var ANNOUNCED_EVERY = 250;
var REQUESTS2 = 64;
var CHUNK = 32768;
var NO_LINKS = ["EPERM", "ENOTSUP", "EOPNOTSUPP"];
var job = null;
var uploads = join5(dataFolder, "uploads");
var stagedPath = ({ transfer }, index) => join5(uploads, `${transfer.id}-${index}`);
mkdirSync(uploads, { recursive: true, mode: 448 });
for (const name of readdirSync(uploads))
  rmSync(join5(uploads, name), { recursive: true, force: true });
var codeOf2 = (error) => error instanceof Error && "code" in error ? error.code : undefined;
var newTransfer = (server) => ({ id: randomBytes2(8).toString("hex"), serverId: server.id, serverName: server.name, done: 0, index: 0, status: "running", message: "" });
var isStaged = ({ staged, size }) => staged === size;
var versionOf = ({ size, mtime }) => `${size} ${Number(mtime)}`;
function refuse(current, reason) {
  current.isRefused = true;
  throw new ServiceError("FAILED", reason);
}
function readTransfer() {
  if (!job)
    return null;
  const canRetry = job.transfer.status === "failed" && !job.isRefused && (job.kind === "download" || job.kind === "upload" && !job.isHandOverLost && job.files.slice(job.transfer.index).every(isStaged));
  return { ...job.transfer, canRetry };
}
var announcing = null;
function announceProgress() {
  announcing ??= setTimeout(() => {
    announcing = null;
    announceState();
  }, ANNOUNCED_EVERY);
}
function requireConnection(serverId) {
  const server = findServer(serverId);
  if (entryOf(serverId).connection.status !== "connected")
    throw new ServiceError("STALE", `Connect to ${server.name} first.`);
  return server;
}
function requireIdle() {
  if (isSavingFile())
    throw new ServiceError("BUSY", "Wait until the file is saved.");
  if (job?.transfer.status === "running")
    throw new ServiceError("BUSY", "Another upload, download or delete is running. Wait until it ends.");
}
function requireNoTransfer() {
  if (job?.transfer.status === "running")
    throw new ServiceError("BUSY", `Wait until the ${job.transfer.kind} ends.`);
}
function requireNoDelete(serverId) {
  if (isSavingFile())
    throw new ServiceError("BUSY", "Wait until the file is saved.");
  if (job?.kind === "delete" && job.transfer.status === "running" && isSameTarget(findServer(job.transfer.serverId), findServer(serverId))) {
    throw new ServiceError("BUSY", "Wait until the delete ends.");
  }
}
function discard() {
  const old = job;
  if (!old)
    return;
  old.controller.abort();
  if (old.kind === "upload") {
    clearTimeout(old.idle);
    old.files.forEach((_, index) => rmSync(stagedPath(old, index), { force: true }));
  }
  job = null;
  announceState();
}
function cancelTransfer(id) {
  if (job?.transfer.id !== id || job.transfer.status !== "running")
    return;
  if (job.kind === "delete")
    fail(job, job.controller, `Deleting ${job.transfer.name} was cancelled, ${unfinished(job)}`);
  else
    discard();
}
function dismissTransfer(id) {
  if (job?.transfer.id === id && job.transfer.status !== "running")
    discard();
}
function unfinished(current) {
  const { name } = current.transfer;
  if (current.kind === "delete")
    return current.itemKind === "folder" ? `so some items in ${name} may remain.` : `so ${name} may not have been deleted.`;
  return `so ${name} was not ${current.kind === "upload" ? "uploaded" : "downloaded"}.`;
}
function forgetTransfer(serverId) {
  if (job?.transfer.serverId === serverId)
    discard();
}
function retryTransfer(id) {
  if (job?.transfer.id !== id || !readTransfer()?.canRetry)
    return;
  requireConnection(job.transfer.serverId);
  Object.assign(job.transfer, { status: "running", message: "" });
  run(job);
  announceState();
}
function fail(current, controller, message) {
  if (controller.signal.aborted || current.transfer.status !== "running")
    return;
  Object.assign(current.transfer, { status: "failed", message });
  controller.abort();
  announceState();
}
async function checkUpload({ id, folder, names }) {
  return withSftp(findServer(id), { verb: "list", noun: "folder", path: folder }, async (sftp) => {
    const versions = new Map;
    for (let start = 0;start < names.length; start += REQUESTS2) {
      await Promise.all(names.slice(start, start + REQUESTS2).map(async (name) => {
        const path = posix3.join(folder, name);
        const found = await lookUp(sftp, "lstat", path);
        if (!found)
          return;
        const target = found.isSymbolicLink() ? await lookUp(sftp, "stat", path) : found;
        if (target?.isDirectory())
          throw new ServiceError("FAILED", `${name} is a folder in ${folder}, and a folder is not replaced.`);
        versions.set(name, target ? versionOf(target) : "");
      }));
    }
    return { taken: names.flatMap((name) => versions.has(name) ? { name, version: versions.get(name) ?? "" } : []) };
  });
}
function startUpload({ id, folder, files, replace }) {
  const server = requireConnection(id);
  requireIdle();
  const twice = files.find(({ name }, index) => files.findIndex((file) => file.name === name) !== index);
  if (twice)
    throw new ServiceError("FAILED", `Two of the files are named ${twice.name}. Upload them one at a time.`);
  discard();
  const transfer = { ...newTransfer(server), kind: "upload", folder, name: files[0]?.name ?? "", count: files.length, total: files.reduce((sum, { size }) => sum + size, 0) };
  const upload = {
    kind: "upload",
    transfer,
    controller: new AbortController,
    isRefused: false,
    isWriting: false,
    isHandOverLost: false,
    idle: setTimeout(() => loseHandOver(upload), HAND_OVER_IDLE),
    files: files.map(({ name, size }) => {
      const { promise, resolve } = Promise.withResolvers();
      if (size === 0)
        resolve();
      return { name, size, agreed: replace.find((replaced) => replaced.name === name)?.version, staged: 0, ready: promise, setReady: resolve };
    })
  };
  upload.files.forEach((_, index) => writeFileSync(stagedPath(upload, index), "", { mode: 384 }));
  job = upload;
  if (upload.files.every(isStaged))
    clearTimeout(upload.idle);
  run(upload);
  announceState();
  return { transfer: transfer.id };
}
function loseHandOver(upload) {
  upload.isHandOverLost = true;
  fail(upload, upload.controller, "The upload was interrupted before OpenChamber had all of it. Choose the files again.");
  announceState();
}
async function uploadPart({ transfer, file, offset }, bytes) {
  const upload = job;
  if (upload?.kind !== "upload" || upload.transfer.id !== transfer || upload.isHandOverLost || upload.transfer.status === "done") {
    throw new ServiceError("STALE", "This upload has ended.");
  }
  const next = upload.files.findIndex((candidate) => !isStaged(candidate));
  const target = upload.files[file];
  if (upload.isWriting || !target || file !== next || offset !== target.staged || offset + bytes.length > target.size) {
    throw new ServiceError("BAD_REQUEST", `The part of file ${file} at ${offset} is not the one that is expected.`);
  }
  upload.isWriting = true;
  upload.idle.refresh();
  const path = stagedPath(upload, file);
  try {
    await appendFile(path, bytes);
  } catch (error) {
    upload.isHandOverLost = true;
    clearTimeout(upload.idle);
    const reason = codeOf2(error) === "ENOSPC" ? "The disk of this computer is full" : `OpenChamber could not keep the file (${messageOf(error)})`;
    fail(upload, upload.controller, `${reason}, so ${target.name} was not uploaded.`);
    announceState();
    throw new ServiceError("STALE", "This upload has ended.");
  } finally {
    upload.isWriting = false;
    if (job !== upload)
      rmSync(path, { force: true });
  }
  target.staged += bytes.length;
  if (!isStaged(target))
    return;
  target.setReady();
  if (upload.files.every(isStaged))
    clearTimeout(upload.idle);
  announceState();
}
async function startDownload({ id, path, folder, isReplacing }) {
  const server = requireConnection(id);
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (["", ".", ".."].includes(name) || name.includes("\x00"))
    throw new ServiceError("FAILED", `${path} cannot be saved, because it has no usable file name.`);
  requireIdle();
  const stats = await withSftp(server, { verb: "read", noun: "file", path }, (sftp) => ask((done) => sftp.stat(path, done)));
  if (!stats.isFile())
    throw new ServiceError("FAILED", `${path} is not a regular file, so it cannot be downloaded.`);
  if (!await inTime(folder, isFolder(folder)))
    throw new ServiceError("FAILED", `There is no folder at ${folder}.`);
  const local = join5(folder, name);
  const existing = await lstat(local).catch(() => null);
  if (existing && await isFolder(local))
    throw new ServiceError("FAILED", `${name} is a folder in ${shortenHome(folder)}, and a folder is not replaced.`);
  if (existing && !isReplacing)
    throw new ServiceError("EXISTS", `${shortenHome(folder)} on this computer already has a file with this name.`);
  await saveLastFolder(folder);
  requireConnection(id);
  requireIdle();
  discard();
  const transfer = { ...newTransfer(server), kind: "download", folder: shortenHome(folder), name, count: 1, total: stats.size };
  const mode = stats.mode & 511 | 384;
  job = { kind: "download", transfer, controller: new AbortController, isRefused: false, path, folder, replaced: existing && versionOf(existing), mode };
  run(job);
  announceState();
  return { transfer: transfer.id };
}
function startDelete({ id, folder, name, kind }) {
  const server = requireConnection(id);
  requireExact(folder, name);
  requireIdle();
  discard();
  const transfer = { ...newTransfer(server), kind: "delete", folder, name, count: 1, total: 0 };
  job = { kind: "delete", transfer, controller: new AbortController, isRefused: false, itemKind: kind };
  run(job);
  announceState();
  return { transfer: transfer.id };
}
async function run(current) {
  const controller = new AbortController;
  current.controller = controller;
  const { signal } = controller;
  const { transfer } = current;
  const { user, host } = findServer(transfer.serverId);
  const { client, closing } = entryOf(transfer.serverId);
  const lost = () => fail(current, controller, `The connection to ${host} was lost, ${unfinished(current)}`);
  if (!client)
    return lost();
  closing.signal.addEventListener("abort", lost);
  const stopped = new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("stopped"))));
  stopped.catch(() => {});
  const unlessStopped = (step) => Promise.race([step, stopped]);
  let stall;
  const moved = () => {
    clearTimeout(stall);
    stall = setTimeout(() => fail(current, controller, `${host} stopped answering, ${unfinished(current)}`), STALLED);
  };
  try {
    moved();
    const opening = openSftp(client);
    opening.then((sftp) => signal.aborted ? sftp.end() : signal.addEventListener("abort", () => sftp.end()), () => {});
    const sftp = await unlessStopped(opening);
    const closed = new Promise((resolve) => sftp.once("close", () => resolve()));
    closed.then(() => lost());
    const running = { sftp, closed, signal, unlessStopped, moved };
    if (current.kind === "download")
      await fetchFile(current, running);
    else if (current.kind === "delete") {
      const kept = await deleteItem({ folder: transfer.folder, name: transfer.name, kind: current.itemKind }, running, () => {
        transfer.done += 1;
        announceProgress();
      });
      if (kept) {
        const isDenied = statusOf(kept) === 3;
        if (current.itemKind === "folder")
          throw new ServiceError("FAILED", `Some items in ${transfer.name} remain. ${isDenied ? `The user ${user} is not allowed to delete them.` : `${host} did not delete them.`}`);
        throw new ServiceError("FAILED", isDenied ? `The user ${user} is not allowed to delete ${transfer.name}.` : `Could not delete ${transfer.name}. ${kept.message}`);
      }
    } else {
      for (const [index, file] of current.files.entries()) {
        if (index < transfer.index)
          continue;
        transfer.index = index;
        transfer.name = file.name;
        announceProgress();
        clearTimeout(stall);
        await unlessStopped(file.ready);
        moved();
        await sendFile(current, file, running);
      }
    }
    if (signal.aborted)
      return;
    transfer.status = "done";
    if (current.kind !== "delete")
      transfer.done = transfer.total;
    announceState();
    sftp.end();
  } catch (error) {
    if (current.kind !== "delete" || error instanceof ServiceError)
      fail(current, controller, explain3(error, transfer, { user, host }));
    else if (statusOf(error) === undefined)
      fail(current, controller, `The file connection to ${host} was closed, ${unfinished(current)}`);
    else
      fail(current, controller, `Could not delete ${transfer.name}, ${unfinished(current)} ${messageOf(error)}`);
  } finally {
    clearTimeout(stall);
    closing.signal.removeEventListener("abort", lost);
  }
}
async function sendFile(upload, file, { sftp, closed, signal, unlessStopped, moved }) {
  const { transfer } = upload;
  const step = (start) => unlessStopped(ask(start));
  const folder = await step((done) => sftp.realpath(transfer.folder, done));
  let target = posix3.join(folder, file.name);
  let mode;
  if (file.agreed !== undefined) {
    const found = await unlessStopped(lookUp(sftp, "lstat", target));
    if (found) {
      if (found.isSymbolicLink())
        target = await step((done) => sftp.realpath(target, done)).catch((error) => statusOf(error) === 2 ? target : Promise.reject(error));
      const stats = await unlessStopped(lookUp(sftp, "stat", target));
      if (!stats)
        throw new ServiceError("FAILED", `${file.name} is a link that leads nowhere, so it was not replaced.`);
      if (!stats.isFile())
        throw new ServiceError("FAILED", `${file.name} is not a regular file on the server, so it was not replaced.`);
      mode = stats.mode & 4095;
    }
  }
  const requireAgreed = async () => {
    const now = await unlessStopped(lookUp(sftp, "stat", target));
    if (now && versionOf(now) !== file.agreed)
      refuse(upload, `${file.name} changed on the server meanwhile, so it was not replaced. Upload it again to replace it.`);
  };
  if (mode !== undefined)
    await requireAgreed();
  const part = posix3.join(posix3.dirname(target), partName());
  const before = upload.files.slice(0, transfer.index).reduce((sum, { size }) => sum + size, 0);
  transfer.done = before;
  try {
    await step((done) => sftp.fastPut(stagedPath(upload, transfer.index), part, {
      ...mode === undefined ? {} : { mode },
      step: (sent) => {
        if (signal.aborted)
          return;
        transfer.done = before + sent;
        moved();
        announceProgress();
      }
    }, (error) => done(error, undefined)));
    if (mode === undefined) {
      await step((done) => sftp.rename(part, target, (error) => done(error, undefined))).catch(async (error) => {
        if (!await unlessStopped(lookUp(sftp, "lstat", target)))
          throw error;
        refuse(upload, `${file.name} appeared on the server meanwhile, so it was not replaced. Upload it again to replace it.`);
      });
    } else {
      await step((done) => sftp.chmod(part, mode, (error) => done(error, undefined)));
      await requireAgreed();
      await step((done) => sftp.ext_openssh_rename(part, target, (error) => done(error, undefined))).catch((error) => {
        if (!messageOf(error).includes("does not support this extended request"))
          throw error;
        throw new ServiceError("FAILED", "This server cannot replace a file in one step. Delete the old file first.");
      });
    }
  } catch (error) {
    removePart(transfer.serverId, part, sftp, closed);
    throw error;
  }
  rmSync(stagedPath(upload, transfer.index), { force: true });
}
async function removePart(serverId, part, old, closed) {
  old.end();
  await closed;
  const { client, connection } = entryOf(serverId);
  if (connection.status !== "connected" || !client)
    return;
  try {
    const sftp = await openSftp(client);
    await ask((done) => sftp.unlink(part, (error) => done(error, undefined))).finally(() => sftp.end());
  } catch {}
}
async function fetchFile(download, running) {
  const { transfer, folder, replaced } = download;
  const target = join5(folder, transfer.name);
  const part = join5(folder, partName());
  const old = replaced === null ? null : await stat2(target).catch(() => null);
  const file = await open2(part, "wx", download.mode);
  try {
    if (old)
      await file.chmod(old.mode & 4095).catch(() => {});
    await copyDown(download, file, running).finally(() => file.close());
    running.signal.throwIfAborted();
    if (replaced === null)
      await placeNew(download, part, target);
    else {
      const now = await lstat(target).catch(() => null);
      if (now && versionOf(now) !== replaced)
        refuse(download, `${transfer.name} changed in ${transfer.folder} meanwhile, so it was not replaced. Download it again to replace it.`);
      await rename2(part, target);
    }
  } finally {
    await rm2(part, { force: true }).catch(() => {});
  }
}
async function placeNew(download, part, target) {
  try {
    await link(part, target);
  } catch (error) {
    if (codeOf2(error) !== "EEXIST") {
      if (!NO_LINKS.includes(String(codeOf2(error))))
        throw error;
      if (!await lstat(target).catch(() => null))
        return rename2(part, target);
    }
    const { name, folder } = download.transfer;
    refuse(download, `${name} appeared in ${folder} meanwhile, so it was not replaced. Download it again to replace it.`);
  }
}
async function copyDown(download, file, { sftp, unlessStopped, moved }) {
  const step = (start) => unlessStopped(ask(start));
  const { transfer, path } = download;
  const handle = await step((done) => sftp.open(path, "r", done));
  const { size } = await step((done) => sftp.fstat(handle, done));
  if (size === 0 && await step((done) => sftp.read(handle, Buffer.alloc(1), 0, 1, 0, done))) {
    refuse(download, `${transfer.name} does not say how large it is, so it cannot be downloaded.`);
  }
  transfer.total = size;
  transfer.done = 0;
  let next = 0;
  let isFailed = false;
  const copyChunks = async () => {
    const buffer = Buffer.allocUnsafe(CHUNK);
    while (next < size && !isFailed) {
      const start = next;
      const length = Math.min(CHUNK, size - start);
      next += length;
      for (let got = 0;got < length; ) {
        const count = await step((done) => sftp.read(handle, buffer, got, length - got, start + got, done));
        if (!count)
          throw new ServiceError("FAILED", `${transfer.name} changed on the server while it was read, so it was not downloaded.`);
        for (let written = 0;written < count; ) {
          written += (await file.write(buffer, got + written, count - written, start + got + written)).bytesWritten;
        }
        got += count;
        transfer.done += count;
        moved();
        announceProgress();
      }
    }
  };
  await Promise.all(Array.from({ length: REQUESTS2 }, () => copyChunks().catch((error) => {
    isFailed = true;
    throw error;
  })));
}
function explain3(error, { kind, name, folder }, { user, host }) {
  if (error instanceof ServiceError)
    return error.message;
  const isUpload = kind === "upload";
  const not = isUpload ? `so ${name} was not uploaded.` : `so ${name} was not saved.`;
  switch (codeOf2(error)) {
    case 2:
      return isUpload ? `The folder ${folder} is gone on ${host}, ${not}` : `${name} is no longer on ${host}.`;
    case 3:
      return isUpload ? `The user ${user} is not allowed to write in ${folder}, ${not}` : `The user ${user} is not allowed to read ${name}.`;
    case 4:
      return isUpload ? `${host} refused to write ${name}. Its disk may be full.` : `${host} could not read ${name}.`;
    case "ENOSPC":
    case "EDQUOT":
      return `The disk of this computer is full, ${not}`;
    case "EACCES":
    case "EPERM":
    case "EROFS":
      return `You are not allowed to write in ${folder} on this computer, ${not}`;
    case "ENOENT":
      return `The folder ${folder} is gone on this computer, ${not}`;
  }
  if (messageOf(error).includes("subsystem"))
    return `${host} does not offer access to files (SFTP).`;
  if (statusOf(error) === undefined && messageOf(error) === "No response from server")
    return `The connection to ${host} was lost, ${not}`;
  return `Could not ${isUpload ? "upload" : "download"} ${name}. ${messageOf(error)}`;
}

// src/service/server.ts
var port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
var token = process.env.OPENCHAMBER_SERVICE_TOKEN;
if (!port || !token)
  throw new Error("OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN must be set");
async function readState(directory) {
  const project = directory && await projectOf(directory);
  const all = readServers();
  const servers = all.filter((server) => server.project === null || server.project === project).map((server) => {
    const { connection, shell } = entryOf(server.id);
    const jump = server.jumpId === null ? null : all.find((candidate) => candidate.id === server.jumpId) ?? null;
    return { ...server, connection, shell: shell && { id: shell.id, end: endOf(shell) }, jump: jump ? jumpInfoOf(jump) : null };
  });
  return { project, canSaveSecrets: canSaveSecrets(), servers, transfer: readTransfer() };
}
async function lockedChange(work) {
  const release = tryServerChange();
  if (!release)
    throw new ServiceError("BUSY", "Another server change is in progress. Try again.");
  try {
    return await work();
  } finally {
    release();
  }
}
var saveServer = (request) => lockedChange(async () => {
  const { directory, secret, probe, ...fields } = request;
  const { id } = fields;
  const servers = readServers();
  const problem = jumpProblem(servers, id, fields.jumpId);
  if (problem)
    throw new ServiceError("BAD_FIELD", "The jump host cannot be used.", { jumpId: problem });
  if (fields.auth === "key" && !await readKey(fields.keyPath)) {
    throw new ServiceError("BAD_FIELD", "The key was not found.", { keyPath: "No private key here. Check the path or choose a key." });
  }
  const project = directory && await projectOf(directory);
  const old = servers.find((server) => server.id === id);
  const hasMoved = old !== undefined && (old.host !== fields.host || old.port !== fields.port);
  const isOther = old !== undefined && !isSameTarget(old, fields);
  const isAttemptOther = isOther || old !== undefined && old.jumpId !== fields.jumpId;
  const tested = trustFromProbe(probe, fields.host, fields.port);
  const name = fields.name || fields.host;
  let hasSecret = secret.kind === "keep" && !isOther && old?.hasSecret === true;
  let warning = null;
  let isSecretDecision = secret.kind !== "keep";
  if (secret.kind === "set") {
    hasSecret = await storeSecret(id, name, secret.value);
    if (!hasSecret) {
      warning = NOT_SAVED;
      await clearSecret(id);
    }
  } else if (old?.hasSecret && !hasSecret) {
    isSecretDecision = true;
    if (!await clearSecret(id))
      warning = NOT_DELETED;
  }
  const secretRevision = (old?.secretRevision ?? 0) + (isSecretDecision ? 1 : 0);
  await changeServers((latest) => {
    const before = latest.find((server) => server.id === id);
    const saved = { ...fields, name, project, hasSecret, secretRevision, trust: tested ?? (!hasMoved && before?.trust || null) };
    return before ? latest.map((server) => server === before ? saved : server) : [...latest, saved];
  });
  if (isAttemptOther && !["connected", "ended"].includes(entryOf(id).connection.status))
    disconnect(id);
  announceState();
  return { warning };
});
var removeServer = (id) => lockedChange(async () => {
  const servers = readServers();
  const server = servers.find((candidate) => candidate.id === id);
  if (!server)
    throw new ServiceError("NOT_FOUND", "This server was removed.");
  const dependents = servers.filter((candidate) => candidate.jumpId === id);
  if (dependents.length > 0) {
    const names = dependents.map((candidate) => candidate.name || candidate.host).join(", ");
    throw new ServiceError("CONFLICT", `This server is used as a jump host by ${names}. Change their Jump host first.`);
  }
  forgetTransfer(id);
  forgetConnection(id);
  await changeServers((latest) => latest.filter((candidate) => candidate.id !== id));
  announceState();
  const isCleared = await clearSecret(id);
  return { warning: server.hasSecret && !isCleared ? NOT_DELETED : null };
});
var routes = new Map([
  ["/state", (body) => readState(stateRequest.parse(body).directory)],
  ["/server/save", (body) => saveServer(saveRequest.parse(body))],
  ["/server/remove", (body) => removeServer(serverRequest.parse(body).id)],
  ["/probe/start", (body) => startProbe(probeStartRequest.parse(body))],
  ["/probe/list", (body) => listProbe(probeListRequest.parse(body))],
  ["/probe/close", async (body) => {
    const { probe, keepTrust } = probeCloseRequest.parse(body);
    await closeProbe(probe, keepTrust);
  }],
  ["/ssh/suggestions", async () => {
    const [hosts, keys] = await Promise.all([readHosts(), readKeys()]);
    return { hosts, keys };
  }],
  ["/ssh/key", async (body) => ({ key: await readKey(keyRequest.parse(body).path) })],
  ["/connect", (body) => {
    const { id, secret, challenge } = connectRequest.parse(body);
    return connect(id, secret, challenge);
  }],
  ["/trust", (body) => {
    const { id, fingerprint } = trustRequest.parse(body);
    return trust(id, fingerprint);
  }],
  ["/disconnect", (body) => disconnect(serverRequest.parse(body).id)],
  ["/files/list", (body) => listFolder(filesRequest.parse(body))],
  ["/files/read", (body) => readRemoteFile(filesRequest.parse(body))],
  ["/files/save", (body, query) => {
    if (!Buffer.isBuffer(body))
      throw new ServiceError("BAD_REQUEST", "The file is sent as bytes.");
    const request = fileSaveQuery.parse(Object.fromEntries(query));
    requireNoTransfer();
    return saveRemoteFile(request, body);
  }],
  ["/files/rename", (body) => {
    const request = renameRequest.parse(body);
    requireNoDelete(request.id);
    return renameItem(request);
  }],
  ["/files/folder", (body) => {
    const request = nameRequest.parse(body);
    requireNoDelete(request.id);
    return createFolder(request);
  }],
  ["/files/file", (body) => {
    const request = nameRequest.parse(body);
    requireNoDelete(request.id);
    return createFile(request);
  }],
  ["/files/delete", (body) => startDelete(deleteRequest.parse(body))],
  ["/upload/check", (body) => checkUpload(uploadCheckRequest.parse(body))],
  ["/upload/start", (body) => startUpload(uploadRequest.parse(body))],
  ["/upload/part", (body, query) => {
    if (!Buffer.isBuffer(body))
      throw new ServiceError("BAD_REQUEST", "A part is sent as bytes.");
    return uploadPart(partQuery.parse(Object.fromEntries(query)), body);
  }],
  ["/local/list", (body) => listLocal(localRequest.parse(body).folder)],
  ["/local/folder", (body) => addFolder(localFolderRequest.parse(body))],
  ["/terminal/log", (body, query) => {
    if (!Buffer.isBuffer(body))
      throw new ServiceError("BAD_REQUEST", "The log is sent as bytes.");
    return saveTerminalLog(terminalLogQuery.parse(Object.fromEntries(query)).server, body);
  }],
  ["/download/start", (body) => startDownload(downloadRequest.parse(body))],
  ["/transfer/cancel", (body) => cancelTransfer(transferRequest.parse(body).id)],
  ["/transfer/retry", (body) => retryTransfer(transferRequest.parse(body).id)],
  ["/transfer/dismiss", (body) => dismissTransfer(transferRequest.parse(body).id)],
  ["/terminal/read", (body) => {
    const request = readRequest.parse(body);
    return readShell(shellOf(request.id, request.shell), request);
  }],
  ["/terminal/input", (body) => {
    const request = inputRequest.parse(body);
    writeShell(openShellOf(request.id, request.shell), request);
  }],
  ["/terminal/size", (body) => {
    const request = sizeRequest.parse(body);
    resizeShell(openShellOf(request.id, request.shell), request);
  }]
]);
function send2(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}
async function readBody(request) {
  const chunks = [];
  for await (const chunk of request)
    chunks.push(chunk);
  const body = Buffer.concat(chunks);
  return request.headers["content-type"] === "application/octet-stream" ? body : JSON.parse(body.toString("utf8"));
}
function failure2(route, error) {
  if (error instanceof ServiceError)
    return { status: 400, body: { error: { code: error.code, message: error.message, fields: error.fields } } };
  if (error instanceof ZodError && (route === "/server/save" || route === "/probe/start")) {
    const fields = Object.fromEntries(error.issues.toReversed().map((issue) => [String(issue.path[0]), issue.message]));
    return { status: 400, body: { error: { code: "BAD_FIELD", message: "Some fields need a change.", fields } } };
  }
  if (error instanceof ZodError && (route === "/files/rename" || route === "/files/folder" || route === "/files/file")) {
    return { status: 400, body: { error: { code: "BAD_FIELD", message: error.issues[0]?.message ?? error.message } } };
  }
  if (error instanceof ZodError || error instanceof SyntaxError) {
    return { status: 400, body: { error: { code: "BAD_REQUEST", message: `${route}: ${error.message}` } } };
  }
  return { status: 500, body: { error: { code: "FAILED", message: `${route} failed: ${messageOf(error)}` } } };
}
createServer(async (request, response) => {
  if (request.headers.authorization !== `Bearer ${token}`)
    return send2(response, 401, {});
  const { pathname: url, searchParams } = new URL(request.url ?? "/", "http://localhost");
  if (request.method === "GET" && url === "/health")
    return send2(response, 200, { ok: true });
  const route = routes.get(url);
  if (request.method !== "POST" || !route)
    return send2(response, 404, {});
  try {
    send2(response, 200, await route(await readBody(request), searchParams) ?? {});
  } catch (error) {
    const { status, body } = failure2(url, error);
    send2(response, status, body);
  }
}).listen(port, "127.0.0.1");
