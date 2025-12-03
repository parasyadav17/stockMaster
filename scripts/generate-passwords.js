const bcrypt = require('bcryptjs');

async function generateHashes() {
    const passwords = ['admin123', 'manager123', 'staff123'];
    const hashes = await Promise.all(passwords.map(p => bcrypt.hash(p, 10)));
    
    console.log('Password hashes:');
    hashes.forEach((hash, i) => {
        console.log(`${passwords[i]}: ${hash}`);
    });
    
    return hashes;
}

generateHashes().catch(console.error);

