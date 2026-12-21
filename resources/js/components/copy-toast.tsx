/** Short toast shown after a copy attempt; it floats, so the page layout never moves. */
export default function CopyToast({ message }: { message: string }) {
    return (
        <div className="amg-toast" role="status" aria-live="polite">
            {message}
        </div>
    );
}
