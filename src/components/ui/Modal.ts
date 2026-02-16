import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class ModalComponent extends BaseComponent {
    type = 'modal';
    name = 'Modal';
    category = 'ui';
    icon = 'maximize';
    description = 'Modal dialog component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        // Trigger button
        const trigger = document.createElement('button');
        trigger.className = 'comp-modal-trigger comp-button comp-button--default';
        trigger.textContent = props.triggerText || 'Open Modal';

        // Modal overlay
        const overlay = document.createElement('div');
        overlay.className = 'comp-modal-overlay';
        overlay.style.display = 'none';

        // Modal container
        const modal = document.createElement('div');
        modal.className = `comp-modal comp-modal--${props.size || 'medium'}`;

        // Modal header
        const header = document.createElement('div');
        header.className = 'comp-modal__header';

        const title = document.createElement('h3');
        title.className = 'comp-modal__title';
        title.textContent = props.title || 'Modal Title';

        const closeBtn = document.createElement('button');
        closeBtn.className = 'comp-modal__close';
        closeBtn.innerHTML = '&times;';
        closeBtn.onclick = () => {
            overlay.style.display = 'none';
        };

        header.appendChild(title);
        header.appendChild(closeBtn);
        modal.appendChild(header);

        // Modal body
        const body = document.createElement('div');
        body.className = 'comp-modal__body';
        body.innerHTML = props.content || 'Modal content goes here';
        modal.appendChild(body);

        // Modal footer
        if (props.footer) {
            const footer = document.createElement('div');
            footer.className = 'comp-modal__footer';
            footer.innerHTML = props.footer;
            modal.appendChild(footer);
        }

        overlay.appendChild(modal);
        wrapper.appendChild(trigger);
        wrapper.appendChild(overlay);

        // Event handlers
        trigger.onclick = () => {
            overlay.style.display = 'flex';
        };

        overlay.onclick = (e) => {
            if (e.target === overlay && props.closeOnOverlay !== false) {
                overlay.style.display = 'none';
            }
        };

        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'triggerText',
                    type: 'string',
                    label: 'Trigger Button Text',
                    default: 'Open Modal',
                    placeholder: 'Button text to open modal'
                },
                {
                    name: 'title',
                    type: 'string',
                    label: 'Modal Title',
                    default: 'Modal Title',
                    placeholder: 'Modal title'
                },
                {
                    name: 'content',
                    type: 'string',
                    label: 'Content',
                    default: '',
                    placeholder: 'Modal content (HTML supported)'
                },
                {
                    name: 'footer',
                    type: 'string',
                    label: 'Footer',
                    default: '',
                    placeholder: 'Footer content'
                },
                {
                    name: 'size',
                    type: 'select',
                    label: 'Size',
                    default: 'medium',
                    options: [
                        { label: 'Small', value: 'small' },
                        { label: 'Medium', value: 'medium' },
                        { label: 'Large', value: 'large' }
                    ]
                },
                {
                    name: 'closeOnOverlay',
                    type: 'boolean',
                    label: 'Close on Overlay Click',
                    default: true
                }
            ]
        };
    }
}
