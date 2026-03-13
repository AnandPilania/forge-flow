import { useEffect } from 'react';
import { useDiagramStore } from '../store/diagramStore';

export function useKeyboardShortcuts() {
    const store = useDiagramStore();

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            // Don't fire when typing in inputs
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

            const isCtrl = e.ctrlKey || e.metaKey;

            if (isCtrl) {
                switch (e.key.toLowerCase()) {
                    case 'z':
                        e.preventDefault();
                        if (e.shiftKey) store.redo();
                        else store.undo();
                        break;
                    case 'y':
                        e.preventDefault();
                        store.redo();
                        break;
                    case 'c':
                        e.preventDefault();
                        store.copy();
                        break;
                    case 'v':
                        e.preventDefault();
                        store.paste();
                        break;
                    case 'x':
                        e.preventDefault();
                        store.cut();
                        break;
                    case 'a':
                        e.preventDefault();
                        store.selectAll();
                        break;
                    case 'd':
                        e.preventDefault();
                        store.duplicateSelected();
                        break;
                    case 'g':
                        e.preventDefault();
                        store.groupSelected();
                        break;
                    case '=':
                    case '+':
                        e.preventDefault();
                        store.zoomIn();
                        break;
                    case '-':
                        e.preventDefault();
                        store.zoomOut();
                        break;
                }
                return;
            }

            switch (e.key) {
                case 'Delete':
                case 'Backspace':
                    store.removeSelected();
                    break;
                case 'Escape':
                    store.deselectAll();
                    store.cancelConnection();
                    break;
                case 'f':
                case 'F':
                    store.fitView();
                    break;
            }
        };

        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [store]);
}
