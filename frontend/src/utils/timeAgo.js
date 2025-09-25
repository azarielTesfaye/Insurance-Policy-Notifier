


export default function timeAgo(createdAt) {
    const createdDate = new Date(createdAt);
    const currentDate = new Date();
    const secondsAgo = Math.floor((currentDate - createdDate) / 1000);

    let interval = Math.floor(secondsAgo / 31536000);
    if (interval >= 1) return `${interval} year${interval > 1 ? 's' : ''} ago`;

    interval = Math.floor(secondsAgo / 2592000);
    if (interval >= 1) return `${interval} month${interval > 1 ? 's' : ''} ago`;

    interval = Math.floor(secondsAgo / 86400);
    if (interval >= 1) return `${interval} day${interval > 1 ? 's' : ''} ago`;

    interval = Math.floor(secondsAgo / 3600);
    if (interval >= 1) return `${interval} hour${interval > 1 ? 's' : ''} ago`;

    interval = Math.floor(secondsAgo / 60);
    if (interval >= 1) return `${interval} minute${interval > 1 ? 's' : ''} ago`;

    return `${secondsAgo} second${secondsAgo > 1 ? 's' : ''} ago`;
}

export const isOlderThan8Hours = (date) => {
    const orderDate = new Date(date);
    const now = new Date();
    const diffInHours = (now - orderDate) / (1000 * 60 * 60);
    return diffInHours > 8;
};