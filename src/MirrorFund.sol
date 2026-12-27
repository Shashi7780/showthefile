// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

/// @title Pays ordinary websites for serving the right piece of a public file when asked
/// @notice TEST VERSION, for BNB testnet. A paid check means: at that moment, this website answered Primus with exactly
///         the piece this contract had just picked. It does not mean the website keeps its own copy, or answers everyone.
/// @dev The proof is never parsed. The contract rebuilds the only text it would accept and asks whether Primus signed
///      exactly that. No admin: nobody can change the signer, move a fund, or stop a payment that was earned.
contract MirrorFund {
    struct Terms {
        bytes32 root; // fixes the name and fingerprint of every piece
        uint32 pieces;
        uint32 odds; // one draw in this many starts a check. 40 means about once an hour
        uint32 window; // seconds to prove a piece once the check has started
        uint32 limit; // most paid checks for one website
        uint64 endsAt;
        uint128 pay; // for one passed check
    }

    struct Fund {
        address owner;
        uint32 open; // checks waiting for an answer, each with its pay set aside
        uint128 left; // not yet paid or set aside
        Terms terms;
    }

    struct Site {
        uint256 fund;
        address payee;
        bool approved;
        bool left;
        bool open; // a check is running
        uint32 piece;
        uint32 passed;
        uint32 notProved;
        uint64 startedAt;
        uint64 lastBlock; // the block that caused the last check
        uint64 lastProofMs; // a proof can only be used once, even if Primus's clock runs ahead
        uint64 joinedMs; // when Primus made the proof of the wallet file
        string base; // for example https://files.example.org/set/
    }

    struct Answer {
        string name; // the piece's file name
        bytes32 sha256Hash;
        bytes32[] path; // shows the piece belongs to the fund
        uint64 timestampMs; // when Primus made the proof
        bytes signature;
    }

    string public constant WALLET_FILE = "mirror-wallet.txt";
    /// Each website gets one draw every 200 blocks, about 90 seconds on BNB Chain. A draw can be used until the next one,
    /// so there is never a choice between two. Skipping a draw only loses that chance to be paid.
    uint256 public constant DRAW_EVERY = 200;
    uint256 public constant SEND_TIME = 5 minutes; // extra time to send a proof that was made inside the window
    uint256 public constant JOIN_AGE = 15 minutes;
    uint256 private constant HALF_ORDER = 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0;
    bytes16 private constant HEX = "0123456789abcdef";

    /// @notice The key Primus signs with. If Primus changes it, this contract stops accepting new proofs.
    address public immutable PRIMUS_SIGNER;
    uint256 public fundCount;
    uint256 public siteCount;
    mapping(uint256 => Fund) public funds;
    mapping(uint256 => Site) public sites;
    mapping(bytes32 => uint256) public siteAt; // by fund and web address
    mapping(address => uint256) public owed;

    event FundOpened(uint256 indexed fund, address indexed owner, bytes32 root);
    event FundAdded(uint256 indexed fund, address indexed from, uint256 amount);
    event Joined(uint256 indexed fund, uint256 indexed site, string base, address payee);
    event Approved(uint256 indexed site);
    event Left(uint256 indexed site);
    event Started(uint256 indexed site, uint256 piece, uint256 causedBy, uint256 answerBy);
    event Passed(uint256 indexed site, uint256 piece, string name, uint256 paid);
    event NotProved(uint256 indexed site, uint256 piece);
    event Closed(uint256 indexed fund, uint256 returned);

    error WrongChain();
    error BadSetup();
    error BadAddress();
    error NotOwner();
    error NotNow();
    error Empty();
    error NotChosen();
    error LimitReached();
    error OutsideWindow();
    error WrongPiece();
    error NotSignedByPrimus();
    error SendFailed();

    constructor(address primusSigner) {
        if (block.chainid != 97) revert WrongChain();
        if (primusSigner == address(0)) revert BadSetup();
        PRIMUS_SIGNER = primusSigner;
    }

    function openFund(Terms calldata t) external payable returns (uint256 id) {
        if (t.root == 0 || t.pieces == 0 || t.odds == 0 || t.limit == 0 || t.pay == 0) revert BadSetup();
        if (t.window < 1 minutes || t.window > 1 days) revert BadSetup();
        if (t.endsAt <= block.timestamp) revert BadSetup();
        id = ++fundCount;
        Fund storage f = funds[id];
        (f.owner, f.left, f.terms) = (msg.sender, uint128(msg.value), t);
        emit FundOpened(id, msg.sender, t.root);
    }

    /// @notice Anyone can add money. It cannot be taken back by the giver.
    function addMoney(uint256 id) external payable {
        Fund storage f = funds[id];
        if (block.timestamp >= f.terms.endsAt) revert NotNow();
        f.left += uint128(msg.value);
        emit FundAdded(id, msg.sender, msg.value);
    }

    /// @notice A website joins by serving a small text file that names its wallet and this fund. Primus proves the file,
    ///         so nobody, not even the fund's owner, can join for a website or change where its money goes.
    /// @dev Serving a new file and calling this again changes the wallet. Anyone can send it.
    function join(uint256 fund, string calldata base, address payee, bool lineEnd, uint64 timestampMs, bytes calldata signature)
        external returns (uint256 id)
    {
        if (block.timestamp >= funds[fund].terms.endsAt) revert NotNow();
        if (payee == address(0)) revert BadSetup();
        _checkBase(bytes(base));
        if (timestampMs > (block.timestamp + 2 minutes) * 1000 || timestampMs + JOIN_AGE * 1000 < block.timestamp * 1000) {
            revert OutsideWindow();
        }
        bytes32 file = sha256(bytes(string.concat(walletFile(fund, payee), lineEnd ? "\n" : "")));
        if (_recover(proofHash(payee, base, WALLET_FILE, file, timestampMs), signature) != PRIMUS_SIGNER) {
            revert NotSignedByPrimus();
        }
        bytes32 key = keccak256(abi.encode(fund, base));
        id = siteAt[key];
        if (id == 0) {
            id = ++siteCount;
            siteAt[key] = id;
            (sites[id].fund, sites[id].base) = (fund, base);
        }
        Site storage s = sites[id];
        if (s.open || timestampMs <= s.joinedMs) revert NotNow();
        (s.payee, s.joinedMs) = (payee, timestampMs);
        emit Joined(fund, id, base, payee);
    }

    /// @notice The fund's owner decides who is checked, so one person cannot sign up hundreds of websites.
    /// @param payee The wallet the owner has seen, so it cannot be swapped just before the approval.
    function approve(uint256 id, address payee) external {
        Site storage s = sites[id];
        if (msg.sender != funds[s.fund].owner) revert NotOwner();
        if (s.left || s.approved || payee != s.payee) revert NotNow();
        s.approved = true;
        s.lastBlock = uint64(block.number); // blocks already seen do not count
        emit Approved(id);
    }

    /// @notice The fund's owner or the website can end it for good. A check already running can still be proved and paid.
    function endSite(uint256 id) external {
        Site storage s = sites[id];
        if (msg.sender != funds[s.fund].owner && msg.sender != s.payee) revert NotOwner();
        s.left = true;
        emit Left(id);
    }

    /// @notice Whether this block's draw starts a check of this website, and of which piece.
    ///         Nobody can work it out before the block exists. Anyone can work out old draws from old block hashes, so
    ///         draws that nobody used can be shown.
    function drawn(uint256 id, uint256 blockNumber) public view returns (bool yes, uint256 piece) {
        bytes32 seed = blockhash(blockNumber);
        if (blockNumber % DRAW_EVERY != 0 || seed == 0) return (false, 0);
        Terms storage t = funds[sites[id].fund].terms;
        yes = uint256(keccak256(abi.encode(seed, address(this), id, "when"))) % t.odds == 0;
        piece = uint256(keccak256(abi.encode(seed, address(this), id, "which"))) % t.pieces;
    }

    /// @notice Step 1. Anyone can start a check, but only with the latest draw, and only if chance chose this website.
    function start(uint256 id, uint256 blockNumber) external {
        Site storage s = sites[id];
        Fund storage f = funds[s.fund];
        if (!s.approved || s.left || s.open || block.timestamp >= f.terms.endsAt) revert NotNow();
        if (s.passed >= f.terms.limit) revert LimitReached();
        if (blockNumber <= s.lastBlock || blockNumber >= block.number || blockNumber + DRAW_EVERY < block.number) {
            revert NotChosen();
        }
        (bool yes, uint256 piece) = drawn(id, blockNumber);
        if (!yes) revert NotChosen();
        if (f.left < f.terms.pay) revert Empty();
        f.left -= f.terms.pay;
        ++f.open;
        (s.open, s.piece) = (true, uint32(piece));
        (s.startedAt, s.lastBlock) = (uint64(block.timestamp), uint64(blockNumber));
        emit Started(id, piece, blockNumber, block.timestamp + f.terms.window);
    }

    /// @notice Step 2. Anyone can send the proof. The website's own wallet is paid, whoever sends it.
    function prove(uint256 id, Answer calldata a) external {
        Site storage s = sites[id];
        Fund storage f = funds[s.fund];
        if (!s.open) revert NotNow();
        uint256 end = uint256(s.startedAt) + f.terms.window;
        if (
            a.timestampMs < uint256(s.startedAt) * 1000 || a.timestampMs <= s.lastProofMs || a.timestampMs > end * 1000
                || block.timestamp > end + SEND_TIME
        ) {
            revert OutsideWindow();
        }
        if (!_inFund(f.terms.root, leaf(s.piece, a.name, a.sha256Hash), a.path)) revert WrongPiece();
        if (_recover(proofHash(s.payee, s.base, a.name, a.sha256Hash, a.timestampMs), a.signature) != PRIMUS_SIGNER) {
            revert NotSignedByPrimus();
        }
        (s.open, s.lastProofMs) = (false, a.timestampMs);
        ++s.passed;
        --f.open;
        owed[s.payee] += f.terms.pay;
        emit Passed(id, s.piece, a.name, f.terms.pay);
    }

    /// @notice Clears a check nobody proved in time. The cause can be the website, Primus, or that nobody ran it.
    function clear(uint256 id) external {
        Site storage s = sites[id];
        Fund storage f = funds[s.fund];
        if (!s.open || block.timestamp <= uint256(s.startedAt) + f.terms.window + SEND_TIME) revert NotNow();
        s.open = false;
        ++s.notProved;
        --f.open;
        f.left += f.terms.pay;
        emit NotProved(id, s.piece);
    }

    function withdraw() external {
        uint256 amount = owed[msg.sender];
        if (amount == 0) revert Empty();
        owed[msg.sender] = 0;
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert SendFailed();
    }

    /// @notice After the end date, what is left goes back to the owner.
    function close(uint256 id) external {
        Fund storage f = funds[id];
        if (msg.sender != f.owner) revert NotOwner();
        if (block.timestamp < f.terms.endsAt || f.open != 0) revert NotNow();
        uint256 amount = f.left;
        if (amount == 0) revert Empty();
        f.left = 0;
        owed[f.owner] += amount;
        emit Closed(id, amount);
    }

    function leaf(uint256 piece, string calldata name, bytes32 sha256Hash) public pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(piece, name, sha256Hash))));
    }

    /// @notice The exact text a website puts in its wallet file. One line, so there are no line ends to get wrong.
    function walletFile(uint256 fund, address payee) public view returns (string memory) {
        return string.concat(
            "wallet 0x", _hex(abi.encodePacked(payee)), " fund ", _number(fund), " contract 0x", _hex(abi.encodePacked(address(this))),
            " chain ", _number(block.chainid)
        );
    }

    /// @notice The hash Primus signs when a website serves this exact file, asked for on behalf of `payee`.
    function proofHash(address payee, string memory base, string memory name, bytes32 sha256Hash, uint64 timestampMs)
        public pure returns (bytes32)
    {
        return keccak256(
            abi.encodePacked(
                payee,
                keccak256(abi.encodePacked(base, name, "GET")),
                keccak256("piece$"),
                '{"SHA256($)":"', _hex(abi.encodePacked(sha256Hash)), '"}',
                '[{"op":"SHA256","field":"$","reveal_id":"piece"}]',
                timestampMs,
                '{"algorithmType":"proxytls"}'
            )
        );
    }

    function _inFund(bytes32 root, bytes32 node, bytes32[] calldata path) private pure returns (bool) {
        for (uint256 i; i < path.length; ++i) {
            node = node < path[i] ? keccak256(abi.encode(node, path[i])) : keccak256(abi.encode(path[i], node));
        }
        return node == root;
    }

    function _recover(bytes32 hash, bytes calldata sig) private pure returns (address) {
        if (sig.length != 65) return address(0);
        bytes32 s = bytes32(sig[32:64]);
        if (uint256(s) > HALF_ORDER) return address(0);
        return ecrecover(hash, uint8(sig[64]), bytes32(sig[0:32]), s);
    }

    /// @dev https, a plain host name, then a folder. No @, port, ? or #, and no part that starts or ends with a dot, so
    ///      the text cannot point somewhere else and one folder has only one spelling.
    function _checkBase(bytes calldata b) private pure {
        if (b.length < 12 || b.length > 200 || bytes8(b[0:8]) != "https://" || b[b.length - 1] != "/") revert BadAddress();
        bool host = true;
        bool dotted;
        bytes1 last = "/";
        for (uint256 i = 8; i < b.length; ++i) {
            bytes1 c = b[i];
            if (c == "/" || c == ".") {
                if (last == "/" || last == ".") revert BadAddress();
                if (c == ".") dotted = true;
                else if (host && !dotted) revert BadAddress();
                else host = false;
            } else if (!((c >= "a" && c <= "z") || (c >= "0" && c <= "9") || c == "-"
                        || (!host && ((c >= "A" && c <= "Z") || c == "_" || c == "~")))) {
                revert BadAddress();
            }
            last = c;
        }
    }

    function _number(uint256 v) private pure returns (string memory) {
        if (v < 10) return string(abi.encodePacked(uint8(48 + v)));
        return string.concat(_number(v / 10), string(abi.encodePacked(uint8(48 + v % 10))));
    }

    function _hex(bytes memory v) private pure returns (string memory) {
        bytes memory out = new bytes(2 * v.length);
        for (uint256 i; i < v.length; ++i) {
            out[2 * i] = HEX[uint8(v[i]) >> 4];
            out[2 * i + 1] = HEX[uint8(v[i]) & 15];
        }
        return string(out);
    }
}
