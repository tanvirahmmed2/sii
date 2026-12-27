'use client';
import React from 'react';

interface LocatedNode {
    zone: string;
    index: number;
    item: any;
}

export function findNodeLocationById(data: any, targetId: string): LocatedNode | null {
    if (!data || !targetId) return null;

    const searchArray = (arr: any[], zoneKey: string): LocatedNode | null => {
        if (!Array.isArray(arr)) return null;
        for (let i = 0; i < arr.length; i++) {
            const node = arr[i];
            if (!node || typeof node !== 'object') continue;
            const nodeId = node.props?.id;
            if (nodeId === targetId) {
                return { zone: zoneKey, index: i, item: node };
            }
            for (const [, v] of Object.entries(node.props || {})) {
                if (Array.isArray(v) && nodeId) {
                    const nested = searchArray(v, `${nodeId}:slot`);
                    if (nested) return nested;
                }
            }
        }
        return null;
    };

    const inRoot = searchArray(data.content || [], 'default-zone');
    if (inRoot) return inRoot;

    for (const [zoneKey, zoneArr] of Object.entries(data.zones || {})) {
        if (Array.isArray(zoneArr)) {
            const found = searchArray(zoneArr, zoneKey);
            if (found) return found;
        }
    }
    return null;
}

interface InlinePuckTextProps {
    nodeId?: string;
    propKey: string;
    rawValue: string;
    renderedValue?: string;
    isEditing?: boolean;
    multiline?: boolean;
    placeholder?: string;
    className?: string;
}

/**
 * Legacy helper kept compatible for config definitions; live inline editing is handled
 * natively inside GrapesJS RTE (double-click any text element on the canvas).
 */
export function InlinePuckText(props: InlinePuckTextProps) {
    return <>{props.renderedValue !== undefined ? props.renderedValue : props.rawValue}</>;
}
