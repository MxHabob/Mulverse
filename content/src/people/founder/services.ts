import type { Service } from './types';

const services: Service[] = [
    {
        color: 'green',
        sticker: 'camera',
        title: 'Brand',
        services: ['Brand Strategy', '360 Creative', 'Art Direction', 'Copywriting', 'Editing', 'Motion Graphics', 'DTP'],
    },
    {
        color: 'darkblue',
        sticker: 'phone',
        title: 'Social',
        services: ['Social Media Strategy', 'Social Media Creative', 'TikTok/Social Shoots', 'Influencer Campaign', 'Scheduling Support', 'Community Management', 'Social Listening'],
    },
    {
        color: 'orange',
        sticker: 'smiley',
        title: 'Activations',
        services: ['Activation Strategy', 'Event Planning', 'Art Direction', 'Production'],
    },
    {
        color: 'maroon',
        sticker: 'hand',
        title: 'Video Production',
        services: ['Campaign Video', 'Branded Content', 'Social Content', 'Marketing Material'],
    },
    {
        color: 'pink',
        sticker: 'heart',
        title: 'With Partners',
        services: ['PR/Journalism', '3D / VFX', 'Food Styling', 'Photography'],
    },
];

export default services;