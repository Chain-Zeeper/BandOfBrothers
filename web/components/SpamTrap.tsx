/** Hidden from people and screen readers. The server refuses any form where it is filled in. */
export default function SpamTrap() {
  return <div className="spam-trap" aria-hidden="true"><input name="bob_extra" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></div>;
}
