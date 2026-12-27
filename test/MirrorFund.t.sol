// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {MirrorFund} from "../src/MirrorFund.sol";
import {TreeVectors} from "./TreeVectors.sol";

interface Vm {
    function warp(uint256) external;
    function roll(uint256) external;
    function chainId(uint256) external;
    function deal(address, uint256) external;
    function prank(address) external;
    function addr(uint256) external pure returns (address);
    function sign(uint256, bytes32) external pure returns (uint8, bytes32, bytes32);
    function setBlockhash(uint256, bytes32) external;
    function toString(uint256) external pure returns (string memory);
    function expectRevert(bytes4) external;
}

contract MirrorFundTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint256 constant KEY = 0xA11CE;
    uint256 constant T0 = 1_798_400_000;
    address constant HOST = address(0xB0B);
    address constant OTHER = address(0xCAFE);
    string constant BASE = "https://files.example.org/pub/";
    MirrorFund m;
    uint256 fund;
    uint256 site;
    // Kept in storage: the optimiser re-reads block.number and block.timestamp after we change them.
    uint256 height = 1000;
    uint256 clock = T0;

    function nextDraw() internal { height = (height / 200 + 1) * 200 + 1; vm.roll(height); }
    function pass(uint256 secs) internal { clock += secs; vm.warp(clock); }
    receive() external payable {}

    function setUp() public {
        vm.warp(T0);
        vm.roll(1000);
        vm.chainId(97);
        vm.deal(address(this), 10 ether);
        m = new MirrorFund(vm.addr(KEY));
        fund = m.openFund{value: 1 ether}(terms());
        site = joinAs(fund, BASE, HOST);
        m.approve(site, HOST);
    }

    function terms() internal view returns (MirrorFund.Terms memory) {
        return MirrorFund.Terms(rootOf(), 4, 4, 10 minutes, 100, uint64(T0 + 30 days), 0.1 ether);
    }
    function joinSig(uint256 key, uint256 f, string memory base, address payee, string memory text, uint256 ms) internal view returns (bytes memory) {
        f;
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, m.proofHash(payee, base, "mirror-wallet.txt", sha256(bytes(text)), uint64(ms)));
        return abi.encodePacked(r, s, v);
    }
    function joinAs(uint256 f, string memory base, address payee) internal returns (uint256) {
        return m.join(f, base, payee, false, uint64(clock * 1000), joinSig(KEY, f, base, payee, m.walletFile(f, payee), clock * 1000));
    }

    // a small tree of four pieces
    function nameOf(uint256 i) internal pure returns (string memory) { return string.concat("part", vm.toString(i), ".txt"); }
    function hashOf(uint256 i) internal pure returns (bytes32) { return sha256(abi.encode("content", i)); }
    function lf(uint256 i) internal view returns (bytes32) { return m.leaf(i, nameOf(i), hashOf(i)); }
    function pair(bytes32 a, bytes32 b) internal pure returns (bytes32) { return a < b ? keccak256(abi.encode(a, b)) : keccak256(abi.encode(b, a)); }
    function rootOf() internal view returns (bytes32) { return pair(pair(lf(0), lf(1)), pair(lf(2), lf(3))); }
    function pathOf(uint256 i) internal view returns (bytes32[] memory p) {
        p = new bytes32[](2);
        p[0] = lf(i ^ 1);
        p[1] = i < 2 ? pair(lf(2), lf(3)) : pair(lf(0), lf(1));
    }
    function signed(uint256 key, address payee, string memory base, uint256 i, uint256 ms) internal view returns (MirrorFund.Answer memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, m.proofHash(payee, base, nameOf(i), hashOf(i), uint64(ms)));
        return MirrorFund.Answer(nameOf(i), hashOf(i), pathOf(i), uint64(ms), abi.encodePacked(r, s, v));
    }
    function start() internal returns (uint256) { return startWith(keccak256("seed")); }
    /// Makes the next block one that chance would choose, then starts the check.
    function startWith(bytes32 seed) internal returns (uint256 piece) {
        nextDraw();
        bool yes;
        while (!yes) {
            seed = keccak256(abi.encode(seed));
            vm.setBlockhash(height - 1, seed);
            (yes, piece) = m.drawn(site, height - 1);
        }
        m.start(site, height - 1);
    }
    function good(uint256 i) internal view returns (MirrorFund.Answer memory) { return signed(KEY, HOST, BASE, i, clock * 1000 + 1); }
    function left() internal view returns (uint256 l) { (,, l,) = m.funds(fund); }
    function score() internal view returns (uint256 p, uint256 n) { (,,,,,, p, n,,,,,) = m.sites(site); }

    function test_right_piece_is_paid() public {
        uint256 i = start();
        vm.prank(OTHER); // anyone can send it
        m.prove(site, good(i));
        require(m.owed(HOST) == 0.1 ether && m.owed(OTHER) == 0 && left() == 0.9 ether, "money");
        (uint256 p, uint256 n) = score();
        require(p == 1 && n == 0, "score");
        vm.prank(HOST);
        m.withdraw();
        require(HOST.balance == 0.1 ether && m.owed(HOST) == 0, "withdrawn");
    }

    /// Every file of funds with 1, 2, 3, 5, 6 and 7 files, with the paths the web app makes.
    function test_the_web_apps_paths_for_uneven_lists() public {
        uint8[6] memory sizes = [1, 2, 3, 5, 6, 7];
        for (uint256 k; k < 6; k++) {
            uint256 n = sizes[k];
            MirrorFund.Terms memory t = terms();
            (t.root, t.pieces, t.odds, t.pay) = (TreeVectors.root(n), uint32(n), 1, 0.001 ether);
            fund = m.openFund{value: 0.1 ether}(t);
            site = joinAs(fund, BASE, HOST);
            m.approve(site, HOST);
            uint256 seen;
            for (uint256 r; seen != (1 << n) - 1; r++) {
                require(r < 90, "not every file was drawn");
                uint256 i = startWith(keccak256(abi.encode(n, r)));
                pass(1);
                MirrorFund.Answer memory a = signed(KEY, HOST, BASE, i, clock * 1000);
                a.path = TreeVectors.path(n, i);
                m.prove(site, a);
                seen |= 1 << i;
            }
        }
    }

    function test_same_proof_twice() public {
        uint256 i = start();
        MirrorFund.Answer memory a = good(i);
        m.prove(site, a);
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.prove(site, a);
    }

    function test_old_proof_in_a_new_check() public {
        uint256 i = start();
        MirrorFund.Answer memory a = good(i);
        m.prove(site, a);
        pass(1 hours);
        uint256 j = startWith(keccak256("again"));
        while (j != i) {
            pass(16 minutes);
            m.clear(site);
            pass(1 hours);
            j = startWith(bytes32(j + clock));
        }
        vm.expectRevert(MirrorFund.OutsideWindow.selector);
        m.prove(site, a);
    }

    function test_different_piece_refused() public {
        uint256 i = start();
        MirrorFund.Answer memory a = good((i + 1) % 4);
        vm.expectRevert(MirrorFund.WrongPiece.selector);
        m.prove(site, a);
    }

    function test_right_name_wrong_content_refused() public {
        uint256 i = start();
        MirrorFund.Answer memory a = good(i);
        a.sha256Hash = keccak256("other content");
        vm.expectRevert(MirrorFund.WrongPiece.selector);
        m.prove(site, a);
    }

    function _bad(MirrorFund.Answer memory a) internal {
        vm.expectRevert(MirrorFund.NotSignedByPrimus.selector);
        m.prove(site, a);
    }

    function test_forged_signatures_refused() public {
        uint256 i = start();
        uint256 ms = clock * 1000 + 1;
        _bad(signed(0xBAD, HOST, BASE, i, ms)); // not Primus's key
        _bad(signed(KEY, HOST, "https://evil.example.com/pub/", i, ms)); // another website
        _bad(signed(KEY, OTHER, BASE, i, ms)); // made for someone else's wallet
        MirrorFund.Answer memory a = good(i);
        a.timestampMs += 1; // time changed after signing
        _bad(a);
        // the second valid form of the same signature
        a = good(i);
        bytes memory g = a.signature;
        bytes32 hi;
        assembly { hi := mload(add(g, 64)) }
        hi = bytes32(0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141 - uint256(hi));
        assembly { mstore(add(g, 64), hi) }
        g[64] = g[64] == bytes1(uint8(27)) ? bytes1(uint8(28)) : bytes1(uint8(27));
        a.signature = g;
        _bad(a);
        a = good(i);
        a.signature = "";
        _bad(a);
    }

    function test_proof_made_before_the_pick_or_too_late() public {
        uint256 i = start();
        uint256 t = clock;
        MirrorFund.Answer memory early = signed(KEY, HOST, BASE, i, t * 1000 - 1);
        vm.expectRevert(MirrorFund.OutsideWindow.selector);
        m.prove(site, early);
        MirrorFund.Answer memory late = signed(KEY, HOST, BASE, i, (t + 10 minutes) * 1000 + 1);
        vm.warp(t + 11 minutes);
        vm.expectRevert(MirrorFund.OutsideWindow.selector);
        m.prove(site, late);
        MirrorFund.Answer memory onTime = signed(KEY, HOST, BASE, i, (t + 10 minutes) * 1000);
        vm.warp(t + 15 minutes); // made in time, sent a little later
        m.prove(site, onTime);
        require(m.owed(HOST) == 0.1 ether, "paid");
    }

    function test_unproved_check_returns_the_money_and_is_counted() public {
        start();
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.clear(site);
        pass(15 minutes + 1);
        m.clear(site);
        (uint256 p, uint256 n) = score();
        require(p == 0 && n == 1 && left() == 1 ether, "score or money");
    }

    function test_nobody_can_choose_the_block() public {
        nextDraw();
        uint256 b = height - 1;
        bytes32 seed;
        bool yes = true;
        while (yes) { seed = keccak256(abi.encode(seed)); vm.setBlockhash(b, seed); (yes,) = m.drawn(site, b); }
        vm.expectRevert(MirrorFund.NotChosen.selector);
        m.start(site, b); // chance did not choose it
        vm.expectRevert(MirrorFund.NotChosen.selector);
        m.start(site, height); // this block is not finished
        vm.expectRevert(MirrorFund.NotChosen.selector);
        m.start(site, height + 9); // the future
        while (!yes) { seed = keccak256(abi.encode(seed)); vm.setBlockhash(b, seed); (yes,) = m.drawn(site, b); }
        vm.roll(b + 201);
        vm.expectRevert(MirrorFund.NotChosen.selector);
        m.start(site, b); // too old to use
        vm.roll(b + 200);
        m.start(site, b);
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.start(site, b); // already running
        height = b + 200;
        pass(16 minutes);
        m.clear(site);
        pass(1 hours);
        vm.expectRevert(MirrorFund.NotChosen.selector);
        m.start(site, b); // the same block cannot be used twice
    }

    /// A website that has only piece 0 looks for a usable block that asks for it. How many can it choose from?
    function test_starter_has_one_block_at_most() public {
        for (uint256 round; round < 20; ++round) {
            uint256 from = height + 1;
            height += 1000;
            vm.roll(height);
            for (uint256 b = height - 250; b < height; ++b) vm.setBlockhash(b, keccak256(abi.encode(round, b)));
            uint256 choices;
            for (uint256 b = height - 250; b < height; ++b) {
                (bool yes,) = m.drawn(site, b);
                if (yes && b >= from && b + 200 >= height) ++choices;
            }
            require(choices <= 1, "the starter can choose between blocks");
        }
    }

    function test_proof_from_a_fast_clock_cannot_be_used_again() public {
        uint256 i = start();
        MirrorFund.Answer memory a = signed(KEY, HOST, BASE, i, (clock + 5 minutes) * 1000);
        m.prove(site, a);
        uint256 n;
        do { // the same piece again, while the proof's time is still ahead
            nextDraw();
            bool yes;
            uint256 j;
            while (!yes || j != i) { vm.setBlockhash(height - 1, keccak256(abi.encode("r", ++n))); (yes, j) = m.drawn(site, height - 1); }
            m.start(site, height - 1);
        } while (false);
        vm.expectRevert(MirrorFund.OutsideWindow.selector);
        m.prove(site, a);
    }

    function test_blocks_from_before_the_approval_do_not_count() public {
        uint256 s2 = joinAs(fund, "https://two.example.org/", OTHER);
        nextDraw();
        bytes32 seed;
        bool yes;
        while (!yes) { seed = keccak256(abi.encode(seed)); vm.setBlockhash(height - 1, seed); (yes,) = m.drawn(s2, height - 1); }
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.start(s2, height - 1); // not approved
        m.approve(s2, OTHER);
        vm.expectRevert(MirrorFund.NotChosen.selector);
        m.start(s2, height - 1);
    }

    function test_limit_per_website() public {
        MirrorFund.Terms memory t = terms();
        t.limit = 1;
        fund = m.openFund{value: 1 ether}(t);
        site = joinAs(fund, BASE, HOST);
        m.approve(site, HOST);
        m.prove(site, good(start()));
        pass(1 hours);
        nextDraw();
        vm.expectRevert(MirrorFund.LimitReached.selector);
        m.start(site, height - 1);
    }

    function _joinFails(string memory base, address payee, string memory text, uint256 key, uint256 ms, bytes4 why) internal {
        bytes memory sig = joinSig(key, fund, base, payee, text, ms);
        vm.expectRevert(why);
        m.join(fund, base, payee, false, uint64(ms), sig);
    }

    function test_joining_needs_the_websites_own_file() public {
        string memory b = "https://new.example.org/";
        bytes4 no = MirrorFund.NotSignedByPrimus.selector;
        uint256 now_ = clock * 1000;
        _joinFails(b, OTHER, m.walletFile(fund, HOST), KEY, now_, no); // the file names another wallet
        _joinFails(b, OTHER, m.walletFile(fund + 1, OTHER), KEY, now_, no); // another fund
        _joinFails(b, OTHER, m.walletFile(fund, OTHER), 0xBAD, now_, no); // not signed by Primus
        _joinFails(b, OTHER, m.walletFile(fund, OTHER), KEY, (clock - 15 minutes) * 1000 - 1, MirrorFund.OutsideWindow.selector);
        _joinFails(b, OTHER, m.walletFile(fund, OTHER), KEY, (clock + 2 minutes) * 1000 + 1, MirrorFund.OutsideWindow.selector);
        // a proof for one website cannot be used for another
        bytes memory sig = joinSig(KEY, fund, b, OTHER, m.walletFile(fund, OTHER), now_);
        vm.expectRevert(no);
        m.join(fund, "https://other.example.org/", OTHER, false, uint64(now_), sig);
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.join(99, b, OTHER, false, uint64(now_), sig); // no such fund
        m.join(fund, b, OTHER, false, uint64(now_), sig);
    }

    function test_wallet_file_text_and_a_final_line_end() public {
        string memory want = string.concat(
            "wallet 0x000000000000000000000000000000000000cafe fund 1 contract ", lower(address(m)), " chain 97");
        require(keccak256(bytes(m.walletFile(1, OTHER))) == keccak256(bytes(want)), "text");
        string memory b = "https://new.example.org/";
        m.join(fund, b, OTHER, true, uint64(clock * 1000), joinSig(KEY, fund, b, OTHER, string.concat(want, "\n"), clock * 1000));
    }
    function lower(address a) internal pure returns (string memory) {
        bytes memory o = new bytes(42);
        (o[0], o[1]) = ("0", "x");
        for (uint256 i; i < 40; ++i) o[41 - i] = bytes("0123456789abcdef")[(uint160(a) >> (4 * i)) & 15];
        return string(o);
    }

    function test_only_the_website_can_change_its_wallet() public {
        bytes memory first = joinSig(KEY, fund, BASE, HOST, m.walletFile(fund, HOST), T0 * 1000);
        uint256 i = start();
        pass(1);
        bytes memory next = joinSig(KEY, fund, BASE, OTHER, m.walletFile(fund, OTHER), clock * 1000);
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.join(fund, BASE, OTHER, false, uint64(clock * 1000), next); // not while a check runs
        m.prove(site, good(i));
        require(m.join(fund, BASE, OTHER, false, uint64(clock * 1000), next) == site, "same place in the list");
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.join(fund, BASE, HOST, false, uint64(T0 * 1000), first); // the old file's proof cannot bring the old wallet back
        pass(1 hours);
        m.prove(site, signed(KEY, OTHER, BASE, start(), clock * 1000 + 1));
        require(m.owed(HOST) == 0.1 ether && m.owed(OTHER) == 0.1 ether, "each paid for its own");
    }

    function test_approval_names_the_wallet_the_owner_saw() public {
        string memory b = "https://new.example.org/";
        uint256 s2 = joinAs(fund, b, OTHER);
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.approve(s2, HOST);
        vm.prank(OTHER);
        vm.expectRevert(MirrorFund.NotOwner.selector);
        m.approve(s2, OTHER);
        m.approve(s2, OTHER);
    }

    function test_leaving() public {
        vm.prank(OTHER);
        vm.expectRevert(MirrorFund.NotOwner.selector);
        m.endSite(site);
        uint256 i = start();
        vm.prank(HOST);
        m.endSite(site);
        m.prove(site, good(i)); // a check already running is still paid
        pass(2 hours);
        nextDraw();
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.start(site, height - 1);
    }

    function test_owner_gets_back_only_what_is_left_and_only_at_the_end() public {
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.close(fund);
        pass(30 days - 1);
        uint256 i = start();
        vm.warp(T0 + 30 days);
        vm.expectRevert(MirrorFund.NotNow.selector);
        m.close(fund); // one check is still open
        m.prove(site, signed(KEY, HOST, BASE, i, (T0 + 30 days) * 1000));
        m.close(fund);
        require(m.owed(address(this)) == 0.9 ether && m.owed(HOST) == 0.1 ether, "split");
        vm.expectRevert(MirrorFund.Empty.selector);
        m.close(fund);
    }

    function test_empty_fund_cannot_promise_pay() public {
        MirrorFund.Terms memory t = terms();
        fund = m.openFund{value: 0.05 ether}(t);
        site = joinAs(fund, BASE, HOST);
        m.approve(site, HOST);
        nextDraw();
        bytes32 seed;
        bool yes;
        while (!yes) { seed = keccak256(abi.encode(seed)); vm.setBlockhash(height - 1, seed); (yes,) = m.drawn(site, height - 1); }
        vm.expectRevert(MirrorFund.Empty.selector);
        m.start(site, height - 1);
        vm.deal(OTHER, 1 ether);
        vm.prank(OTHER);
        m.addMoney{value: 0.05 ether}(fund);
        m.start(site, height - 1);
    }

    function test_strange_addresses_refused() public {
        string[16] memory bad = ["http://a.example/x/", "https://a.example/x", "https://good.org@evil.com/x/", "https://a.example:8443/x/",
            "https://a.example/x?y=/", "https://a.example/x#/", "https:///x/abcde/", "https://a.example//x/", "https://A.example/x/", "https://a.example/ x/",
            "https://a.example/x/../y/", "https://a.example/./x/", "https://a.example./x/", "https://.a.example/", "https://localhost/", "https://a.example/%2e/"];
        bytes memory sig = new bytes(65);
        for (uint256 i; i < 16; ++i) {
            vm.expectRevert(MirrorFund.BadAddress.selector);
            m.join(fund, bad[i], HOST, false, uint64(clock * 1000), sig);
        }
    }

    function testFuzz_money_always_adds_up(uint256 seed) public {
        for (uint256 k; k < 12; ++k) {
            uint256 r = uint256(keccak256(abi.encode(seed, k)));
            if (left() < 0.1 ether) break;
            uint256 i = startWith(bytes32(r));
            require(i < 4, "piece");
            if (r % 3 != 0) m.prove(site, good(i));
            else { pass(16 minutes); m.clear(site); }
            require(address(m).balance == left() + m.owed(HOST), "adds up");
            pass(1 hours);
        }
    }

    /// A proof Primus really made on 27 December 2026 for https://ftp.ripe.net/rfc/rfc3.txt
    function test_real_primus_proof_has_the_layout_we_expect() public {
        MirrorFund real = new MirrorFund(0x5Ed3176045F68617B0958a61ac1868875C98C14d);
        bytes32 h = 0xfc6b8d93a449fe48d21d5519632b79f4d40a08077e134ed2bd529595485040bd;
        uint64 ms = 1798375067615;
        address payee = 0x615cdAcA2C2Cd2BFfBb23cbd8DEbca975D8822cE;
        // Primus's real proof of a page hash, checked against the text the contract builds
        bytes memory sig = hex"21cf478faa1d3e93462f45eb528ae2adec6513cc2f5b784b036827ea91874501141054b67741ffc3b4ed741e9125c71dedc609975347689af77930b4d5ea84f91b";
        (bytes32 r, bytes32 ss, uint8 v) = (bytes32(0), bytes32(0), uint8(sig[64]));
        assembly { r := mload(add(sig, 32)) ss := mload(add(sig, 64)) }
        require(ecrecover(real.proofHash(payee, "https://ftp.ripe.net/rfc/", "rfc3.txt", h, ms), v, r, ss) == real.PRIMUS_SIGNER(), "Primus");
        require(ecrecover(real.proofHash(OTHER, "https://ftp.ripe.net/rfc/", "rfc3.txt", h, ms), v, r, ss) != real.PRIMUS_SIGNER(), "other wallet");
    }
}
