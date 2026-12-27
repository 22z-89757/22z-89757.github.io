---
title: 算法训练day5 -- 哈希表part01
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day5 -- 哈希表part01

- 哈希表的概念和实现以及冲突处理等：

  文章讲解：[哈希表理论基础 | 哈希表 | 哈希函数 | 哈希碰撞 | 代码随想录](https://programmercarl.com/%E5%93%88%E5%B8%8C%E8%A1%A8%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html#%E5%93%88%E5%B8%8C%E8%A1%A8)

  推荐去看此视频讲解（原作者：蓝不过海呀 | 平台：bilibili）：[散列表(哈希表) - 散列函数, 冲突处理, 平均查找长度(ASL)_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV13NwveLE1D/?spm_id_from=333.337.search-card.all.click&vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

### 242.有效的字母异位词

- 力扣题目链接：[242. 有效的字母异位词 - 力扣（LeetCode）](https://leetcode.cn/problems/valid-anagram/description/)
- 文章讲解：[242.有效的字母异位词 | 哈希表 | 数组 | 字符统计 | 代码随想录](https://programmercarl.com/0242.%E6%9C%89%E6%95%88%E7%9A%84%E5%AD%97%E6%AF%8D%E5%BC%82%E4%BD%8D%E8%AF%8D.html)
- 视频讲解：[学透哈希表，数组使用有技巧！Leetcode：242.有效的字母异位词_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1YG411p7BA/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

数组起到哈希法的作用

```csharp
public class Solution {
    public bool IsAnagram(string s, string t) {
        int[] record = new int[26];   //对应26个字母
        foreach (var i in s){
            record[i - 'a']++;
        }
        foreach (var i in t){
            record[i - 'a']--;
        }
        for (int i = 0; i < 26; i++){
            if (record[i] != 0){
                return false;
            }
        }
        return true;
    }
}
```

### 349.两个数组的交集

- 力扣题目链接：[349. 两个数组的交集 - 力扣（LeetCode）](https://leetcode.cn/problems/intersection-of-two-arrays/description/)
- 文章讲解：[349. 两个数组的交集 | 哈希表 | 集合 | 代码随想录](https://programmercarl.com/0349.%E4%B8%A4%E4%B8%AA%E6%95%B0%E7%BB%84%E7%9A%84%E4%BA%A4%E9%9B%86.html)
- 视频讲解：[学透哈希表，set使用有技巧！Leetcode：349. 两个数组的交集_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1ba411S7wu/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

#### 用List<int>来实现

```csharp
public class Solution {
    public int[] Intersection(int[] nums1, int[] nums2) {
        int[] record = new int[1001]; //0 <= nums1[i], nums2[i] <= 1000
        List<int> ans = new List<int>();
        foreach (var i in nums1){
            record[i]++;
        }
        foreach (var i in nums2){
            if (record[i] != 0){
                ans.Add(i);
                record[i] = 0;  //防止相同数字再次触发
            }
        }
        return ans.ToArray();
    }
}
```

#### 用HashSet<int>来实现

```csharp
public class Solution {
    public int[] Intersection(int[] nums1, int[] nums2) {
        HashSet<int> a = new HashSet<int>();
        HashSet<int> b = new HashSet<int>();
        foreach (var i in nums1){
            a.Add(i);
        }
        foreach (var i in nums2){
            b.Add(i);
        }
        a.IntersectWith(b);  //利用HashSet的IntersetWith方法
        return a.ToArray();
    }
}
```

### 202.快乐数

- 力扣题目链接：[202. 快乐数 - 力扣（LeetCode）](https://leetcode.cn/problems/happy-number/description/)
- 文章讲解：[第202题. 快乐数 | 哈希法 | 集合 | 无限循环检测 | 代码随想录](https://programmercarl.com/0202.%E5%BF%AB%E4%B9%90%E6%95%B0.html)

---

由“无限循环”推断出会有重复

当我们遇到了要快速判断一个元素是否出现集合里的时候，就要考虑哈希法了

```csharp
public class Solution {
    public bool IsHappy(int n) {
        HashSet<int> record = new HashSet<int>();
        while(record.Add(n)){  //已经有该元素就跳出循环（非快乐数）
            int sum = 0;
            while(n > 0){
                sum += (n % 10) * (n % 10);
                n = n / 10;
            }
            if (sum == 1){
                return true;
            }
            n = sum;
        }
        return false;
    }
}
```

### 1.两数之和

- 力扣题目链接：[1. 两数之和 - 力扣（LeetCode）](https://leetcode.cn/problems/two-sum/description/)
- 文章讲解：[1. 两数之和｜哈希表 Map 解法｜O(n)时间复杂度｜数组查找算法核心技巧 | 代码随想录](https://programmercarl.com/0001.%E4%B8%A4%E6%95%B0%E4%B9%8B%E5%92%8C.html)
- 视频讲解：[梦开始的地方，Leetcode：1.两数之和，学透哈希表，map使用有技巧！_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1aT41177mK/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

这里使用哈希法就可以将时间复杂度从O(n2)降低到O(n)，免去了每个元素查找是否有对应答案的遍历步骤

```csharp
public class Solution {
    public int[] TwoSum(int[] nums, int target) {
        Dictionary<int, int> dic = new Dictionary<int ,int>();
        for (int i = 0; i < nums.Length; i++){     //遍历时边存储边查找
            if (dic.ContainsKey(target - nums[i])){
                return new int[]{i, dic[target - nums[i]]};
            }
            if (!dic.ContainsKey(nums[i])){
                dic.Add(nums[i], i);    //存储键值对的含义: 元素值 -- 元素对应下标
            }
        }
        return new int[]{0, 0};
    }
}
```

‍
