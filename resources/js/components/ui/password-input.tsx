import { Eye, EyeOff } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useState } from 'react';

/** A password field with an eye button that shows or hides the typed text. */
export default function PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;
    const label = visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';

    return (
        <span className="amg-password">
            <input
                {...props}
                type={visible ? 'text' : 'password'}
                autoCapitalize="off"
                spellCheck={false}
            />
            <button
                type="button"
                aria-label={label}
                aria-pressed={visible}
                title={label}
                onClick={() => setVisible(!visible)}
            >
                <Icon size={18} aria-hidden="true" />
            </button>
        </span>
    );
}
