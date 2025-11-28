// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract CarbonTraceContract {
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    struct MetaDataRecord {
        string did;
        bytes32 data_hash;
        string data_type;
        uint256 timestamp;
    }

    struct DataRecord {
        string did; // 存储数据的唯一标识符
        string data_mi; 
        string data_type; // 数据类型
    }

    //记录每层的根
    bytes32 public power_plantRootHash;
    bytes32 public carbon_exchangeRootHash;
    bytes32 public regulatorRootHash;

    //记录每一个根的元数据
    MetaDataRecord[] public power_plantMetaDataRecords;
    MetaDataRecord[] public carbon_exchangeMetaDataRecords;
    MetaDataRecord[] public regulatorMetaDataRecords;

    //记录每一个原数据
    mapping (string => DataRecord) public DataRecords;

    // 事件定义
    event RootHashStored(
        bytes32 indexed rootHash,
        uint256 timestamp,
        string indexed RootType
    );

    event GetRootHash(
        address indexed Applicant,
        bytes32 indexed rootHash,
        uint256 timestamp,
        string indexed RootType
    );

    event MetaDataStored(
        string indexed did,
        bytes32  data_hash,
        string indexed data_type,
        uint256 timestamp,
        bytes32 indexed root_hash
    );

    event GetMetaData(
        address indexed Applicant,
        string indexed data_type,
        uint256 timestamp
    );

    event DataStored(
        string indexed did,
        string indexed data_mi,
        string indexed data_type,
        uint256 timestamp
    );

    event DataGet(
        address indexed Applicant,
        string indexed did,
        string indexed data_mi,
        uint256 timestamp
    );


    function Storepower_plantRootHash (bytes32 _rootHash) public{
        require(msg.sender == owner, "only owner can store");
        require(_rootHash != bytes32(0), "Root hash cannot be zero");

        // 存储记录
        power_plantRootHash = _rootHash;
        
        emit RootHashStored(_rootHash, block.timestamp, "power_plant");
    }

    function Getpower_plantRootHash () public returns(bytes32){
        emit GetRootHash(msg.sender, power_plantRootHash, block.timestamp, "power_plant");
        return power_plantRootHash;
    }

    function Storecarbon_exchangeRootHash (bytes32 _rootHash) public{
        require(msg.sender == owner, "only owner can store");
        require(_rootHash != bytes32(0), "Root hash cannot be zero");

        // 存储记录
        carbon_exchangeRootHash = _rootHash;
        
        emit RootHashStored(_rootHash, block.timestamp, "carbon_exchange");
    }

    function Getcarbon_exchangeRootHash () public returns(bytes32){
        emit GetRootHash(msg.sender, carbon_exchangeRootHash, block.timestamp, "carbon_exchange");
        return carbon_exchangeRootHash;
    }

    function StoreregulatorRootHash (bytes32 _rootHash) public{
        require(msg.sender == owner, "only owner can store");
        require(_rootHash != bytes32(0), "Root hash cannot be zero");

        // 存储记录
        regulatorRootHash = _rootHash;
        
        emit RootHashStored(_rootHash, block.timestamp, "regulator");
    }

    function GetregulatorRootHash () public returns(bytes32){
        emit GetRootHash(msg.sender, regulatorRootHash, block.timestamp, "regulator");
        return regulatorRootHash;
    }

    function Storepower_plantMetaData(MetaDataRecord[] memory Metadatas) public{
        require(msg.sender == owner, "only owner can store");
        if(power_plantMetaDataRecords.length > 0){
            delete power_plantMetaDataRecords;
        }
        for(uint i=0;i<Metadatas.length;i++){
            power_plantMetaDataRecords.push(Metadatas[i]);
            emit MetaDataStored(Metadatas[i].did, Metadatas[i].data_hash, Metadatas[i].data_type, Metadatas[i].timestamp, power_plantRootHash);
        }
    }

    function Getpower_plantMetaData() public returns(MetaDataRecord[] memory){
        emit GetMetaData(msg.sender, "power_plant", block.timestamp);
        return power_plantMetaDataRecords;
    }

    function Storecarbon_exchangeMetaData(MetaDataRecord[] memory Metadatas) public{
        require(msg.sender == owner, "only owner can store");
        if(carbon_exchangeMetaDataRecords.length > 0){
            delete carbon_exchangeMetaDataRecords;
        }
        for(uint i=0;i<Metadatas.length;i++){
            carbon_exchangeMetaDataRecords.push(Metadatas[i]);
            emit MetaDataStored(Metadatas[i].did, Metadatas[i].data_hash, Metadatas[i].data_type, Metadatas[i].timestamp, carbon_exchangeRootHash);
        }
    }

    function Getcarbon_exchangeMetaData() public returns(MetaDataRecord[] memory){
        emit GetMetaData(msg.sender, "carbon_exchange", block.timestamp);
        return carbon_exchangeMetaDataRecords;
    }

    function StoreregulatorMetaData(MetaDataRecord[] memory Metadatas) public{
        require(msg.sender == owner, "only owner can store");
        if(regulatorMetaDataRecords.length > 0){
            delete regulatorMetaDataRecords;
        }
        for(uint i=0;i<Metadatas.length;i++){
            regulatorMetaDataRecords.push(Metadatas[i]);
            emit MetaDataStored(Metadatas[i].did, Metadatas[i].data_hash, Metadatas[i].data_type, Metadatas[i].timestamp, regulatorRootHash);
        }
    }

    function GetregulatorMetaData() public returns(MetaDataRecord[] memory){
        emit GetMetaData(msg.sender, "regulator", block.timestamp);
        return regulatorMetaDataRecords;
    }

    function StoreData(DataRecord memory Data) public{ 
        require(msg.sender == owner, "only owner can store");
        DataRecords[Data.did] = Data;
        emit DataStored(Data.did, Data.data_mi, Data.data_type, block.timestamp);
    }

    function GetData(string memory did) public returns(DataRecord memory){
        emit DataGet(msg.sender, DataRecords[did].did, DataRecords[did].data_mi, block.timestamp);
        return DataRecords[did];
    }
}