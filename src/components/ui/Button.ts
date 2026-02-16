import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class ButtonComponent extends BaseComponent {
    type = 'button';
    name = 'Button';
    category = 'ui';
    icon = 'click';
    description = 'Interactive button component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const button = document.createElement('button');
        button.className = `comp-button comp-button--${props.variant || 'default'}`;
        if (props.size) {
            button.classList.add(`comp-button--${props.size}`);
        }
        if (props.disabled) {
            button.disabled = true;
        }

        // Icon
        if (props.icon) {
            const iconSpan = document.createElement('span');
            iconSpan.className = 'comp-button__icon';
            iconSpan.textContent = props.icon;
            button.appendChild(iconSpan);
        }

        // Text
        const textSpan = document.createElement('span');
        textSpan.className = 'comp-button__text';
        textSpan.textContent = props.text || 'Button';
        button.appendChild(textSpan);

        // Click handler
        if (props.onClick) {
            button.addEventListener('click', () => {
                try {
                    eval(props.onClick);
                } catch (e) {
                    console.error('Button click handler error:', e);
                }
            });
        }

        wrapper.appendChild(button);
        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'text',
                    type: 'string',
                    label: 'Button Text',
                    default: 'Click me',
                    placeholder: 'Enter button text'
                },
                {
                    name: 'variant',
                    type: 'select',
                    label: 'Variant',
                    default: 'default',
                    options: [
                        { label: 'Default', value: 'default' },
                        { label: 'Primary', value: 'primary' },
                        { label: 'Success', value: 'success' },
                        { label: 'Warning', value: 'warning' },
                        { label: 'Danger', value: 'danger' }
                    ]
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
                    name: 'icon',
                    type: 'string',
                    label: 'Icon',
                    default: '',
                    placeholder: 'Emoji or icon name'
                },
                {
                    name: 'disabled',
                    type: 'boolean',
                    label: 'Disabled',
                    default: false
                },
                {
                    name: 'onClick',
                    type: 'code',
                    label: 'Click Handler',
                    default: '',
                    placeholder: 'JavaScript code'
                }
            ]
        };
    }
}
