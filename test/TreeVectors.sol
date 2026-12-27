// SPDX-License-Identifier: MIT
// Made by scripts/tree-vectors.mjs from web/lib/set.ts. Do not edit.
pragma solidity 0.8.36;

library TreeVectors {
    function root(uint256 n) internal pure returns (bytes32) {
        if (n == 1) return 0xead71408758b4a7e376b5a3457e823a1e614ecc24bc9fbfe0bc495a1d0a55662;
        if (n == 2) return 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc;
        if (n == 3) return 0xea66cfabbef667f26717df237895571a13a6beafa7e590fd47119b597695fac9;
        if (n == 5) return 0x493548ae64b56fe255db20946e1b96b72b3807d2ee19f1a9e47bf666c985f9d9;
        if (n == 6) return 0x72d15814e5427abba5d5171c9d006b4aa8efbcef6d67c9d6d52cf029b387c8ce;
        if (n == 7) return 0xa9e31375fd9540b741be184039cb156f563059ac84bfe1686a2b98ef81464f1a;
        revert();
    }

    function path(uint256 n, uint256 i) internal pure returns (bytes32[] memory p) {
        if (n == 1 && i == 0) { p = new bytes32[](0);  return p; }
        if (n == 2 && i == 0) { p = new bytes32[](1); p[0] = 0xe71acd65671609b1bec95f39704ea59d24409f3e85bf4566e792d35bf9f1d312; return p; }
        if (n == 2 && i == 1) { p = new bytes32[](1); p[0] = 0xead71408758b4a7e376b5a3457e823a1e614ecc24bc9fbfe0bc495a1d0a55662; return p; }
        if (n == 3 && i == 0) { p = new bytes32[](2); p[0] = 0xe71acd65671609b1bec95f39704ea59d24409f3e85bf4566e792d35bf9f1d312; p[1] = 0x952a94143f93599beb23166d36c88d4288752f57c173dce9ebeff3fce86a54fa; return p; }
        if (n == 3 && i == 1) { p = new bytes32[](2); p[0] = 0xead71408758b4a7e376b5a3457e823a1e614ecc24bc9fbfe0bc495a1d0a55662; p[1] = 0x952a94143f93599beb23166d36c88d4288752f57c173dce9ebeff3fce86a54fa; return p; }
        if (n == 3 && i == 2) { p = new bytes32[](1); p[0] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; return p; }
        if (n == 5 && i == 0) { p = new bytes32[](3); p[0] = 0xe71acd65671609b1bec95f39704ea59d24409f3e85bf4566e792d35bf9f1d312; p[1] = 0x01e8f3954351a05276048906047a9abb272402984eec7f2a5ae103d70ed2a594; p[2] = 0x20864b3ade97f1d99767355325be93a1f0b6e4c8af0eebe0a70d1b26ad718043; return p; }
        if (n == 5 && i == 1) { p = new bytes32[](3); p[0] = 0xead71408758b4a7e376b5a3457e823a1e614ecc24bc9fbfe0bc495a1d0a55662; p[1] = 0x01e8f3954351a05276048906047a9abb272402984eec7f2a5ae103d70ed2a594; p[2] = 0x20864b3ade97f1d99767355325be93a1f0b6e4c8af0eebe0a70d1b26ad718043; return p; }
        if (n == 5 && i == 2) { p = new bytes32[](3); p[0] = 0x5ea6eaf79c627dbb8e60a1b7e9f7b690762652080ef8b71572467b368bc3076f; p[1] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; p[2] = 0x20864b3ade97f1d99767355325be93a1f0b6e4c8af0eebe0a70d1b26ad718043; return p; }
        if (n == 5 && i == 3) { p = new bytes32[](3); p[0] = 0x952a94143f93599beb23166d36c88d4288752f57c173dce9ebeff3fce86a54fa; p[1] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; p[2] = 0x20864b3ade97f1d99767355325be93a1f0b6e4c8af0eebe0a70d1b26ad718043; return p; }
        if (n == 5 && i == 4) { p = new bytes32[](1); p[0] = 0x5382613b2b0c35a7ed28a2a137a029b15886321b2314e38f0e680ef245a49592; return p; }
        if (n == 6 && i == 0) { p = new bytes32[](3); p[0] = 0xe71acd65671609b1bec95f39704ea59d24409f3e85bf4566e792d35bf9f1d312; p[1] = 0x01e8f3954351a05276048906047a9abb272402984eec7f2a5ae103d70ed2a594; p[2] = 0x97338bed003452b560c95e0b2ac384d22244981df12fe8bedd7eb2a5ad66c545; return p; }
        if (n == 6 && i == 1) { p = new bytes32[](3); p[0] = 0xead71408758b4a7e376b5a3457e823a1e614ecc24bc9fbfe0bc495a1d0a55662; p[1] = 0x01e8f3954351a05276048906047a9abb272402984eec7f2a5ae103d70ed2a594; p[2] = 0x97338bed003452b560c95e0b2ac384d22244981df12fe8bedd7eb2a5ad66c545; return p; }
        if (n == 6 && i == 2) { p = new bytes32[](3); p[0] = 0x5ea6eaf79c627dbb8e60a1b7e9f7b690762652080ef8b71572467b368bc3076f; p[1] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; p[2] = 0x97338bed003452b560c95e0b2ac384d22244981df12fe8bedd7eb2a5ad66c545; return p; }
        if (n == 6 && i == 3) { p = new bytes32[](3); p[0] = 0x952a94143f93599beb23166d36c88d4288752f57c173dce9ebeff3fce86a54fa; p[1] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; p[2] = 0x97338bed003452b560c95e0b2ac384d22244981df12fe8bedd7eb2a5ad66c545; return p; }
        if (n == 6 && i == 4) { p = new bytes32[](2); p[0] = 0xf041ddf0ee30381150be1738a42ba72df77d94714c3f8b0c5a08ae6d46a0e4ca; p[1] = 0x5382613b2b0c35a7ed28a2a137a029b15886321b2314e38f0e680ef245a49592; return p; }
        if (n == 6 && i == 5) { p = new bytes32[](2); p[0] = 0x20864b3ade97f1d99767355325be93a1f0b6e4c8af0eebe0a70d1b26ad718043; p[1] = 0x5382613b2b0c35a7ed28a2a137a029b15886321b2314e38f0e680ef245a49592; return p; }
        if (n == 7 && i == 0) { p = new bytes32[](3); p[0] = 0xe71acd65671609b1bec95f39704ea59d24409f3e85bf4566e792d35bf9f1d312; p[1] = 0x01e8f3954351a05276048906047a9abb272402984eec7f2a5ae103d70ed2a594; p[2] = 0x508d281cea728851553dd2a9443956978d8f795ef71d91719ddbef071ea67342; return p; }
        if (n == 7 && i == 1) { p = new bytes32[](3); p[0] = 0xead71408758b4a7e376b5a3457e823a1e614ecc24bc9fbfe0bc495a1d0a55662; p[1] = 0x01e8f3954351a05276048906047a9abb272402984eec7f2a5ae103d70ed2a594; p[2] = 0x508d281cea728851553dd2a9443956978d8f795ef71d91719ddbef071ea67342; return p; }
        if (n == 7 && i == 2) { p = new bytes32[](3); p[0] = 0x5ea6eaf79c627dbb8e60a1b7e9f7b690762652080ef8b71572467b368bc3076f; p[1] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; p[2] = 0x508d281cea728851553dd2a9443956978d8f795ef71d91719ddbef071ea67342; return p; }
        if (n == 7 && i == 3) { p = new bytes32[](3); p[0] = 0x952a94143f93599beb23166d36c88d4288752f57c173dce9ebeff3fce86a54fa; p[1] = 0x21dc4f33c7d72056b59ba97d9b529585e0913c190858a2c8c2d6ac5553b078fc; p[2] = 0x508d281cea728851553dd2a9443956978d8f795ef71d91719ddbef071ea67342; return p; }
        if (n == 7 && i == 4) { p = new bytes32[](3); p[0] = 0xf041ddf0ee30381150be1738a42ba72df77d94714c3f8b0c5a08ae6d46a0e4ca; p[1] = 0x5cde433cc238705f5953f2f65ff3fca13d85ce534107357232ea35c85ffcdad2; p[2] = 0x5382613b2b0c35a7ed28a2a137a029b15886321b2314e38f0e680ef245a49592; return p; }
        if (n == 7 && i == 5) { p = new bytes32[](3); p[0] = 0x20864b3ade97f1d99767355325be93a1f0b6e4c8af0eebe0a70d1b26ad718043; p[1] = 0x5cde433cc238705f5953f2f65ff3fca13d85ce534107357232ea35c85ffcdad2; p[2] = 0x5382613b2b0c35a7ed28a2a137a029b15886321b2314e38f0e680ef245a49592; return p; }
        if (n == 7 && i == 6) { p = new bytes32[](2); p[0] = 0x97338bed003452b560c95e0b2ac384d22244981df12fe8bedd7eb2a5ad66c545; p[1] = 0x5382613b2b0c35a7ed28a2a137a029b15886321b2314e38f0e680ef245a49592; return p; }
        revert();
    }
}
