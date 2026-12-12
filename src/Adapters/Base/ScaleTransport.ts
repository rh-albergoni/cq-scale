/** Byte pipe to one scale. Serial, TCP, memory or anything the app brings in `bridge.transport`. */
export interface ScaleTransport {
  /** Normalized port name. Key of the port queue: two sessions on the same id never read at the same time. */
  readonly id: string;
  /** `false` before `open()`, after `close()` and when the port drops by itself (cable pulled). */
  readonly isOpen: boolean;
  /** Opens the port. Throws a port or dependency error. */
  open(): Promise<void>;
  write(bytes: Uint8Array): Promise<void>;
  /** Every chunk that arrives, as it arrives. Returns the unsubscribe. */
  onData(listener: (bytes: Uint8Array) => void): () => void;
  /** Drops what is waiting in the port buffers. */
  flush(): Promise<void>;
  /** Closes the port. Closing a closed port does nothing. */
  close(): Promise<void>;
}
