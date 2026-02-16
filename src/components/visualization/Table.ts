import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class TableComponent extends BaseComponent {
    type = 'table';
    name = 'Table';
    category = 'visualization';
    icon = 'table';
    description = 'Data table component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'comp-table-container';

        // Title
        if (props.title) {
            const title = document.createElement('h3');
            title.className = 'comp-table__title';
            title.textContent = props.title;
            container.appendChild(title);
        }

        // Parse data
        let tableData: { headers: string[]; rows: any[][] } = { headers: [], rows: [] };
        if (props.data) {
            try {
                tableData = typeof props.data === 'string' ? JSON.parse(props.data) : props.data;
            } catch (e) {
                console.warn('Failed to parse table data:', e);
            }
        }

        if (tableData.headers.length === 0) {
            tableData = {
                headers: ['Column 1', 'Column 2', 'Column 3'],
                rows: [
                    ['Row 1, Cell 1', 'Row 1, Cell 2', 'Row 1, Cell 3'],
                    ['Row 2, Cell 1', 'Row 2, Cell 2', 'Row 2, Cell 3']
                ]
            };
        }

        const table = document.createElement('table');
        table.className = 'comp-table';

        // Apply striped style
        if (props.striped !== false) {
            table.classList.add('comp-table--striped');
        }

        // Apply bordered style
        if (props.bordered) {
            table.classList.add('comp-table--bordered');
        }

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');

        for (const header of tableData.headers) {
            const th = document.createElement('th');
            th.textContent = header;
            headerRow.appendChild(th);
        }

        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');

        for (const row of tableData.rows) {
            const tr = document.createElement('tr');

            for (let i = 0; i < tableData.headers.length; i++) {
                const td = document.createElement('td');
                const cellValue = row[i];

                if (cellValue !== undefined) {
                    // Handle special cell types
                    if (typeof cellValue === 'object' && cellValue !== null) {
                        if (cellValue.type === 'badge') {
                            const badge = document.createElement('span');
                            badge.className = `comp-badge comp-badge--${cellValue.variant || 'default'}`;
                            badge.textContent = cellValue.text;
                            td.appendChild(badge);
                        } else if (cellValue.type === 'link') {
                            const link = document.createElement('a');
                            link.href = cellValue.url || '#';
                            link.textContent = cellValue.text || cellValue.url;
                            td.appendChild(link);
                        } else {
                            td.textContent = JSON.stringify(cellValue);
                        }
                    } else {
                        td.textContent = String(cellValue);
                    }
                }

                tr.appendChild(td);
            }

            tbody.appendChild(tr);
        }

        table.appendChild(tbody);
        container.appendChild(table);
        wrapper.appendChild(container);

        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: '',
                    placeholder: 'Table title'
                },
                {
                    name: 'striped',
                    type: 'boolean',
                    label: 'Striped Rows',
                    default: true
                },
                {
                    name: 'bordered',
                    type: 'boolean',
                    label: 'Bordered',
                    default: false
                },
                {
                    name: 'data',
                    type: 'code',
                    label: 'Data (JSON)',
                    default: JSON.stringify({
                        headers: ['Name', 'Status', 'Score'],
                        rows: [
                            ['Alice', { type: 'badge', text: 'Active', variant: 'success' }, 95],
                            ['Bob', { type: 'badge', text: 'Pending', variant: 'warning' }, 78],
                            ['Charlie', { type: 'badge', text: 'Inactive', variant: 'danger' }, 62]
                        ]
                    }, null, 2),
                    placeholder: '{"headers": [...], "rows": [[...], ...]}'
                }
            ]
        };
    }
}
